// SQLite storage for satellite and debris data (F014), using Node's built-in node:sqlite.
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { SatcatEntry, TleRecord } from './satellites.ts';

export interface StoredObject extends TleRecord {
  objectId: string | null;
  type: string | null;
  owner: string | null;
  launchDate: string | null;
  opsStatus: string | null;
  apogeeKm: number | null;
  perigeeKm: number | null;
  inclinationDeg: number | null;
  rcsM2: number | null;
  periodMin: number | null;
}

export type SatDb = ReturnType<typeof openSatDb>;

export function openSatDb(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    CREATE TABLE IF NOT EXISTS gp (
      group_name TEXT NOT NULL, norad_id INTEGER NOT NULL, name TEXT NOT NULL,
      line1 TEXT NOT NULL, line2 TEXT NOT NULL, PRIMARY KEY (group_name, norad_id));
    CREATE TABLE IF NOT EXISTS satcat (
      norad_id INTEGER PRIMARY KEY, object_id TEXT, type TEXT, owner TEXT, launch_date TEXT,
      ops_status TEXT, apogee REAL, perigee REAL, inclination REAL, rcs REAL, period REAL);
    CREATE TABLE IF NOT EXISTS fetch_log (source TEXT PRIMARY KEY, fetched_at INTEGER NOT NULL);
  `);

  // Databases from before a SATCAT column was added (F020 rcs, F026 period) get it, and SATCAT
  // is downloaded again on the next request to fill it.
  const satcatCols = (db.prepare('PRAGMA table_info(satcat)').all() as { name: string }[]).map((c) => c.name);
  for (const col of ['rcs', 'period']) {
    if (satcatCols.includes(col)) continue;
    db.exec(`ALTER TABLE satcat ADD COLUMN ${col} REAL`);
    db.prepare("DELETE FROM fetch_log WHERE source = 'satcat'").run();
  }

  const transaction = (fn: () => void) => {
    db.exec('BEGIN');
    try {
      fn();
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  };
  const logFetch = db.prepare('INSERT OR REPLACE INTO fetch_log (source, fetched_at) VALUES (?, ?)');

  return {
    /** Replace one CelesTrak group's records in a single transaction. */
    saveGroup(group: string, records: TleRecord[], at: number) {
      const del = db.prepare('DELETE FROM gp WHERE group_name = ?');
      const ins = db.prepare('INSERT OR REPLACE INTO gp (group_name, norad_id, name, line1, line2) VALUES (?, ?, ?, ?, ?)');
      transaction(() => {
        del.run(group);
        for (const r of records) ins.run(group, r.noradId, r.name, r.line1, r.line2);
        logFetch.run(`gp:${group}`, at);
      });
    },

    saveSatcat(entries: Iterable<SatcatEntry>, at: number) {
      const ins = db.prepare(
        `INSERT OR REPLACE INTO satcat (norad_id, object_id, type, owner, launch_date, ops_status, apogee, perigee, inclination, rcs, period)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      );
      transaction(() => {
        db.exec('DELETE FROM satcat');
        for (const s of entries) {
          ins.run(s.noradId, s.objectId, s.type, s.owner, s.launchDate, s.opsStatus, s.apogeeKm, s.perigeeKm, s.inclinationDeg, s.rcsM2, s.periodMin);
        }
        logFetch.run('satcat', at);
      });
    },

    lastFetched(source: string): number | undefined {
      const row = db.prepare('SELECT fetched_at FROM fetch_log WHERE source = ?').get(source) as
        | { fetched_at: number }
        | undefined;
      return row?.fetched_at;
    },

    /** Objects in any of the given CelesTrak groups, joined with SATCAT (one row per object). */
    loadGroups(groups: string[]): StoredObject[] {
      const marks = groups.map(() => '?').join(',');
      const rows = db
        .prepare(
          `SELECT g.norad_id, MIN(g.name) AS name, MIN(g.line1) AS line1, MIN(g.line2) AS line2,
                  s.object_id, s.type, s.owner, s.launch_date, s.ops_status, s.apogee, s.perigee, s.inclination, s.rcs, s.period
           FROM gp g LEFT JOIN satcat s ON s.norad_id = g.norad_id
           WHERE g.group_name IN (${marks})
           GROUP BY g.norad_id ORDER BY g.norad_id`,
        )
        .all(...groups) as Record<string, string | number | null>[];
      return rows.map((r) => ({
        noradId: r.norad_id as number,
        name: r.name as string,
        line1: r.line1 as string,
        line2: r.line2 as string,
        objectId: (r.object_id as string) ?? null,
        type: (r.type as string) ?? null,
        owner: (r.owner as string) ?? null,
        launchDate: (r.launch_date as string) ?? null,
        opsStatus: (r.ops_status as string) ?? null,
        apogeeKm: (r.apogee as number) ?? null,
        perigeeKm: (r.perigee as number) ?? null,
        inclinationDeg: (r.inclination as number) ?? null,
        rcsM2: (r.rcs as number) ?? null,
        periodMin: (r.period as number) ?? null,
      }));
    },
  };
}
