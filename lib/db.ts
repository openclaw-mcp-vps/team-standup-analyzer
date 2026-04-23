import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { Pool } from "pg";

import type { StandupEntry, StandupInput } from "@/types/standup";

type PurchaseRecord = {
  email: string;
  provider: "stripe" | "lemonsqueezy";
  providerEventId: string;
  paidAt: string;
};

type LocalStore = {
  standups: StandupEntry[];
  purchases: PurchaseRecord[];
};

const databaseUrl = process.env.DATABASE_URL;
const pool = databaseUrl
  ? new Pool({
      connectionString: databaseUrl,
      ssl:
        databaseUrl.includes("localhost") || databaseUrl.includes("127.0.0.1")
          ? false
          : {
              rejectUnauthorized: false
            }
    })
  : null;

const localStorePath = path.join(process.cwd(), "data", "store.json");

let schemaInitialized = false;

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function normalizeBlockers(blockers: string[]) {
  const seen = new Set<string>();
  return blockers
    .map((blocker) => blocker.trim())
    .filter((blocker) => blocker.length > 0)
    .filter((blocker) => {
      const key = blocker.toLowerCase();
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
}

async function ensureSchema() {
  if (!pool || schemaInitialized) {
    return;
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS standup_entries (
      id TEXT PRIMARY KEY,
      team_id TEXT NOT NULL,
      member_name TEXT NOT NULL,
      standup_date DATE NOT NULL,
      attended BOOLEAN NOT NULL,
      blockers TEXT[] NOT NULL DEFAULT '{}',
      tasks_planned INTEGER NOT NULL,
      tasks_completed INTEGER NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT 'manual',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS standup_entries_team_date_idx
      ON standup_entries (team_id, standup_date DESC);

    CREATE TABLE IF NOT EXISTS purchase_access (
      email TEXT NOT NULL,
      provider TEXT NOT NULL,
      provider_event_id TEXT PRIMARY KEY,
      paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS purchase_access_email_idx
      ON purchase_access (email);
  `);

  schemaInitialized = true;
}

async function readLocalStore(): Promise<LocalStore> {
  try {
    const raw = await readFile(localStorePath, "utf8");
    return JSON.parse(raw) as LocalStore;
  } catch {
    const emptyStore: LocalStore = {
      standups: [],
      purchases: []
    };
    await mkdir(path.dirname(localStorePath), { recursive: true });
    await writeFile(localStorePath, JSON.stringify(emptyStore, null, 2), "utf8");
    return emptyStore;
  }
}

async function writeLocalStore(store: LocalStore) {
  await mkdir(path.dirname(localStorePath), { recursive: true });
  await writeFile(localStorePath, JSON.stringify(store, null, 2), "utf8");
}

function buildEntry(input: StandupInput): StandupEntry {
  return {
    ...input,
    blockers: normalizeBlockers(input.blockers),
    id: randomUUID(),
    createdAt: new Date().toISOString()
  };
}

export function getStorageMode() {
  return pool ? "postgres" : "local-json";
}

export async function saveStandupEntry(input: StandupInput): Promise<StandupEntry> {
  const entry = buildEntry(input);

  if (pool) {
    await ensureSchema();
    const result = await pool.query<{
      id: string;
      team_id: string;
      member_name: string;
      standup_date: string;
      attended: boolean;
      blockers: string[];
      tasks_planned: number;
      tasks_completed: number;
      notes: string;
      source: "manual" | "slack" | "teams";
      created_at: string;
    }>(
      `
        INSERT INTO standup_entries (
          id,
          team_id,
          member_name,
          standup_date,
          attended,
          blockers,
          tasks_planned,
          tasks_completed,
          notes,
          source
        )
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
        RETURNING id, team_id, member_name, standup_date, attended, blockers, tasks_planned, tasks_completed, notes, source, created_at
      `,
      [
        entry.id,
        entry.teamId,
        entry.memberName,
        entry.date,
        entry.attended,
        entry.blockers,
        entry.tasksPlanned,
        entry.tasksCompleted,
        entry.notes,
        entry.source
      ]
    );

    const row = result.rows[0];
    return {
      id: row.id,
      teamId: row.team_id,
      memberName: row.member_name,
      date: row.standup_date,
      attended: row.attended,
      blockers: row.blockers,
      tasksPlanned: row.tasks_planned,
      tasksCompleted: row.tasks_completed,
      notes: row.notes,
      source: row.source,
      createdAt: row.created_at
    };
  }

  const store = await readLocalStore();
  store.standups.push(entry);
  await writeLocalStore(store);
  return entry;
}

export async function listStandupEntries(teamId: string, startDate: string, endDate: string): Promise<StandupEntry[]> {
  if (pool) {
    await ensureSchema();
    const result = await pool.query<{
      id: string;
      team_id: string;
      member_name: string;
      standup_date: string;
      attended: boolean;
      blockers: string[];
      tasks_planned: number;
      tasks_completed: number;
      notes: string;
      source: "manual" | "slack" | "teams";
      created_at: string;
    }>(
      `
      SELECT id, team_id, member_name, standup_date, attended, blockers, tasks_planned, tasks_completed, notes, source, created_at
      FROM standup_entries
      WHERE team_id = $1
        AND standup_date >= $2::date
        AND standup_date <= $3::date
      ORDER BY standup_date ASC, created_at ASC
    `,
      [teamId, startDate, endDate]
    );

    return result.rows.map((row) => ({
      id: row.id,
      teamId: row.team_id,
      memberName: row.member_name,
      date: row.standup_date,
      attended: row.attended,
      blockers: row.blockers,
      tasksPlanned: row.tasks_planned,
      tasksCompleted: row.tasks_completed,
      notes: row.notes,
      source: row.source,
      createdAt: row.created_at
    }));
  }

  const store = await readLocalStore();
  return store.standups
    .filter((entry) => entry.teamId === teamId)
    .filter((entry) => entry.date >= startDate && entry.date <= endDate)
    .sort((a, b) => {
      if (a.date === b.date) {
        return a.createdAt.localeCompare(b.createdAt);
      }
      return a.date.localeCompare(b.date);
    });
}

export async function recordPaidCustomer(params: {
  email: string;
  provider: "stripe" | "lemonsqueezy";
  providerEventId: string;
}) {
  const payload: PurchaseRecord = {
    email: normalizeEmail(params.email),
    provider: params.provider,
    providerEventId: params.providerEventId,
    paidAt: new Date().toISOString()
  };

  if (pool) {
    await ensureSchema();
    await pool.query(
      `
      INSERT INTO purchase_access (email, provider, provider_event_id, paid_at)
      VALUES ($1,$2,$3,$4)
      ON CONFLICT (provider_event_id) DO NOTHING
    `,
      [payload.email, payload.provider, payload.providerEventId, payload.paidAt]
    );
    return;
  }

  const store = await readLocalStore();
  const exists = store.purchases.some((purchase) => purchase.providerEventId === payload.providerEventId);
  if (!exists) {
    store.purchases.push(payload);
    await writeLocalStore(store);
  }
}

export async function hasPaidAccess(email: string): Promise<boolean> {
  const normalizedEmail = normalizeEmail(email);

  if (pool) {
    await ensureSchema();
    const result = await pool.query<{ has_access: boolean }>(
      `
      SELECT EXISTS(
        SELECT 1 FROM purchase_access
        WHERE email = $1
      ) AS has_access
    `,
      [normalizedEmail]
    );
    return result.rows[0]?.has_access ?? false;
  }

  const store = await readLocalStore();
  return store.purchases.some((purchase) => purchase.email === normalizedEmail);
}
