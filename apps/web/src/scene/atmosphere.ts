import {
  AdditiveBlending,
  BackSide,
  Color,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  TextureLoader,
  Vector3,
  type MeshStandardMaterial,
  type Texture,
} from 'three';
import { ATMOSPHERE_RADIUS, RIM_POWER, SIN_TWILIGHT_DAY, SIN_TWILIGHT_NIGHT } from '../atmosphere';
import type { GraphicsEffects } from '../graphics';

/** NASA Black Marble 2016, the night side's city lights (F046, level Full). */
export const CITY_LIGHTS_TEXTURE_URL = '/textures/earth_city_lights.jpg';

// Atmosphere glow, twilight edge and city lights (F046). The maths lives in ../atmosphere.ts; the GLSL below
// uses the same constants, passed in as defines.

const COLORS = {
  inner: '#cfefff', // pale cyan-white hugging the surface
  outer: '#2a6bd8', // deep blue further out
  twilight: '#ff7a3c', // sunset orange-red
  haze: '#7fb8ff', // haze on the globe's own edge
  city: '#ffcc88', // warm street lights
};

const DEFINES = {
  ATMOSPHERE_RADIUS: ATMOSPHERE_RADIUS.toFixed(6),
  SIN_DAY: SIN_TWILIGHT_DAY.toFixed(6),
  SIN_NIGHT: SIN_TWILIGHT_NIGHT.toFixed(6),
  RIM_POWER: RIM_POWER.toFixed(1),
};

// dayFactor() from ../atmosphere.ts, and how strongly a point is in the twilight band (1 at the horizon).
const GLSL_HELPERS = /* glsl */ `
float f046DayFactor(float s) { return smoothstep(SIN_NIGHT, SIN_DAY, s); }
float f046Twilight(float day) { return 4.0 * day * (1.0 - day); }
`;

const SHELL_VERTEX = /* glsl */ `
varying vec3 vWorldPos;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

// Drawn on the far side of the shell (BackSide). For each pixel, find how close the line of sight
// passes to the Earth's centre: just above the surface is pale and bright, the top of the shell is
// clear. The point where it passes closest decides day, twilight or night for that part of the rim.
const SHELL_FRAGMENT = /* glsl */ `
uniform vec3 uSunDir;
uniform float uSunShaded;
uniform vec3 uInner;
uniform vec3 uOuter;
uniform vec3 uTwilightColor;
varying vec3 vWorldPos;
${GLSL_HELPERS}
void main() {
  vec3 dir = normalize(vWorldPos - cameraPosition);
  vec3 closest = vWorldPos - dot(vWorldPos, dir) * dir;
  float b = length(closest);
  if (b < 1.0) discard; // the line of sight hits the Earth
  float h = clamp((b - 1.0) / (ATMOSPHERE_RADIUS - 1.0), 0.0, 1.0);
  float day = mix(1.0, f046DayFactor(dot(closest / b, uSunDir)), uSunShaded);
  float tw = f046Twilight(day) * uSunShaded;
  vec3 col = mix(uInner, uOuter, smoothstep(0.0, 0.55, h));
  col = mix(col, uTwilightColor, tw * 0.85);
  float density = (1.0 - h) * (1.0 - h);
  float light = 0.04 + 0.96 * max(day, tw);
  gl_FragColor = vec4(col * density * light, 1.0);
  #include <colorspace_fragment>
}
`;

// Added to the Earth's MeshStandardMaterial: a warm twilight band, haze at the globe's edge and
// city lights on the night side. The texture coordinates get their own varying, because the
// plain globe shown while the Earth picture loads has no map (and so no vMapUv).
const GLOBE_UNIFORMS = /* glsl */ `
uniform vec3 uSunDir;
uniform float uAtmosphere;
uniform float uSunShaded;
uniform vec3 uHaze;
uniform vec3 uTwilightColor;
uniform sampler2D uCityMap;
uniform float uCityLights;
uniform vec3 uCityColor;
varying vec2 vF046Uv;
${GLSL_HELPERS}
`;
const GLOBE_EFFECTS = /* glsl */ `
{
  vec3 nV = normalize(vNormal);
  vec3 sunV = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
  float day = mix(1.0, f046DayFactor(dot(nV, sunV)), uSunShaded);
  float tw = f046Twilight(day) * uSunShaded * uAtmosphere;
  outgoingLight += diffuseColor.rgb * uTwilightColor * tw * 0.25;
  float rim = pow(1.0 - clamp(dot(nV, normalize(vViewPosition)), 0.0, 1.0), RIM_POWER);
  outgoingLight += uHaze * rim * (0.04 + 0.96 * day) * uAtmosphere * 0.6;
  // The Black Marble map tints unlit land faintly (about 59 of 255): keep only the lights.
  float lum = dot(texture2D(uCityMap, vF046Uv).rgb, vec3(0.2126, 0.7152, 0.0722));
  float lights = smoothstep(0.25, 0.6, lum);
  outgoingLight += uCityColor * lights * (1.0 - day) * uCityLights * 1.4; // cityLightsStrength = 1 - day
}
#include <opaque_fragment>
`;

export interface AtmosphereHandle {
  /** The glowing shell; hidden unless the effects include the atmosphere. */
  mesh: Mesh<SphereGeometry, ShaderMaterial>;
  /** Add the twilight band and edge haze to an Earth material (call again when it is replaced). */
  patchGlobe(material: MeshStandardMaterial): void;
  /** Direction towards the Sun, in world space (any length). */
  setSunDirection(v: { x: number; y: number; z: number }): void;
  setEffects(effects: GraphicsEffects): void;
}

/** `after`: the city lights picture waits for this (the Earth picture loading first). */
export function createAtmosphere({ after = Promise.resolve() }: { after?: Promise<unknown> } = {}): AtmosphereHandle {
  // One set of uniforms, shared by the shell and the Earth material.
  const sunDir = { value: new Vector3(1, 0, 0) };
  const sunShaded = { value: 1 };
  const atmosphereOn = { value: 0 };
  const twilightColor = { value: new Color(COLORS.twilight) };
  const cityMap = { value: null as Texture | null };
  const cityLightsOn = { value: 0 };
  let cityRequested = false;
  let cityWanted = false;

  const material = new ShaderMaterial({
    vertexShader: SHELL_VERTEX,
    fragmentShader: SHELL_FRAGMENT,
    defines: DEFINES,
    uniforms: {
      uSunDir: sunDir,
      uSunShaded: sunShaded,
      uInner: { value: new Color(COLORS.inner) },
      uOuter: { value: new Color(COLORS.outer) },
      uTwilightColor: twilightColor,
    },
    side: BackSide,
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new Mesh(new SphereGeometry(ATMOSPHERE_RADIUS, 128, 64), material);
  mesh.visible = false;
  mesh.raycast = () => {}; // never blocks hovering (F017)

  const globeUniforms = {
    uSunDir: sunDir,
    uAtmosphere: atmosphereOn,
    uSunShaded: sunShaded,
    uHaze: { value: new Color(COLORS.haze) },
    uTwilightColor: twilightColor,
    uCityMap: cityMap,
    uCityLights: cityLightsOn,
    uCityColor: { value: new Color(COLORS.city) },
  };

  const showCityLights = () => {
    cityLightsOn.value = cityWanted && cityMap.value ? 1 : 0;
  };
  // Downloaded only the first time the lights are wanted. Until then, or if it fails, the night
  // side looks as it does at the Atmosphere level.
  const requestCityLights = () => {
    if (cityRequested) return;
    cityRequested = true;
    void after.finally(() =>
      new TextureLoader().load(
        CITY_LIGHTS_TEXTURE_URL,
        (texture) => {
          cityMap.value = texture; // raw values: the thresholds are in the picture's own 0 to 1 scale
          showCityLights();
        },
        undefined,
        (err) => console.error('City lights picture failed to load; showing the night side without them.', err),
      ),
    );
  };

  return {
    mesh,
    patchGlobe(globeMaterial) {
      globeMaterial.defines = { ...globeMaterial.defines, ...DEFINES };
      globeMaterial.customProgramCacheKey = () => 'f046-globe';
      globeMaterial.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, globeUniforms);
        shader.vertexShader = shader.vertexShader
          .replace('void main() {', 'varying vec2 vF046Uv;\nvoid main() {')
          .replace('#include <uv_vertex>', '#include <uv_vertex>\n\tvF046Uv = uv;');
        shader.fragmentShader = shader.fragmentShader
          .replace('void main() {', `${GLOBE_UNIFORMS}\nvoid main() {`)
          .replace('#include <opaque_fragment>', GLOBE_EFFECTS);
      };
      globeMaterial.needsUpdate = true;
    },
    setSunDirection({ x, y, z }) {
      sunDir.value.set(x, y, z).normalize();
    },
    setEffects(effects) {
      mesh.visible = effects.atmosphere;
      atmosphereOn.value = effects.atmosphere ? 1 : 0;
      sunShaded.value = effects.sunShaded ? 1 : 0;
      cityWanted = effects.cityLights;
      if (cityWanted) requestCityLights();
      showCityLights();
    },
  };
}
