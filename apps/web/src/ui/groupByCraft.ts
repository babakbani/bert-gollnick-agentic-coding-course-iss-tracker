export interface Person {
  name: string;
  craft: string;
}

/** Group people by craft: ISS first, then the other craft alphabetically; names keep their order. */
export function groupByCraft(people: Person[]): { craft: string; names: string[] }[] {
  const groups = new Map<string, string[]>();
  for (const p of people) groups.set(p.craft, [...(groups.get(p.craft) ?? []), p.name]);
  return [...groups.entries()]
    .sort(([a], [b]) => (a === 'ISS' ? -1 : b === 'ISS' ? 1 : a.localeCompare(b)))
    .map(([craft, names]) => ({ craft, names }));
}
