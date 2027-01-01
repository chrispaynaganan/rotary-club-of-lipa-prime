import "server-only";
import postgres from "postgres";

const address = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
export const hasDatabase = Boolean(address);

const store = globalThis as unknown as { clubSql?: postgres.Sql; clubReady?: Promise<void> };

/** One small pool per server. Works with Neon, Supabase, or any other Postgres. */
export function db() {
  if (!address) throw new Error("No database is connected. Set DATABASE_URL.");
  if (!store.clubSql) {
    const url = new URL(address);
    const local = ["localhost", "127.0.0.1"].includes(url.hostname);
    // Hosts add their own options (sslmode, supa, channel_binding) that the driver would pass on as unknown settings.
    url.search = "";
    store.clubSql = postgres(url.toString(), { ssl: local ? false : "require", prepare: false, max: 3, idle_timeout: 20, connect_timeout: 10, onnotice: () => {} });
  }
  return store.clubSql;
}

/** Creates the tables the first time they are needed. Safe to run again. */
export function ready() {
  store.clubReady ??= createTables().catch((error) => {
    store.clubReady = undefined;
    throw error;
  });
  return store.clubReady;
}

async function createTables() {
  await db().begin(async (sql) => {
    await sql`select pg_advisory_xact_lock(3820)`;
    // A schema of its own, with row level security on, keeps these tables out of any public data API.
    await sql.unsafe(`
      create schema if not exists club;
      create table if not exists club.users (
        id uuid primary key default gen_random_uuid(),
        name text not null, email text not null unique, password text,
        owner boolean not null default false, active boolean not null default true,
        access jsonb not null default '{}',
        age_group text not null default '', gender text not null default '', profession text not null default '', town text not null default '',
        created_at timestamptz not null default now(), last_seen timestamptz
      );
      create table if not exists club.sessions (token text primary key, user_id uuid not null references club.users on delete cascade, expires_at timestamptz not null);
      create table if not exists club.links (token text primary key, user_id uuid not null references club.users on delete cascade, expires_at timestamptz not null);
      create table if not exists club.attempts (who text not null, at timestamptz not null default now());
      create index if not exists attempts_who on club.attempts (who, at);
      create table if not exists club.content (key text primary key, value jsonb not null, version integer not null default 1, saved_at timestamptz not null default now(), saved_by text not null);
      create table if not exists club.revisions (id bigint generated always as identity primary key, key text not null, value jsonb not null, saved_at timestamptz not null default now(), saved_by text not null);
      create table if not exists club.pages (
        path text primary key, kind text not null, live jsonb, draft jsonb, version integer not null default 1,
        removed boolean not null default false, saved_at timestamptz not null default now(), saved_by text not null, published_at timestamptz
      );
      create table if not exists club.page_versions (id bigint generated always as identity primary key, path text not null, value jsonb not null, saved_at timestamptz not null default now(), saved_by text not null);
      create index if not exists page_versions_path on club.page_versions (path, id);
      create table if not exists club.events (
        id uuid primary key default gen_random_uuid(),
        date date not null, start_time text not null default '', end_time text not null default '',
        kind text not null, title text not null, topic text not null default '', speaker text not null default '', venue text not null default '',
        agenda text not null default '', minutes text not null default '',
        minutes_public boolean not null default false, published boolean not null default true,
        updated_at timestamptz not null default now()
      );
      create index if not exists events_date on club.events (date);
      create table if not exists club.media (id uuid primary key default gen_random_uuid(), type text not null, bytes bytea not null, name text not null default '', created_at timestamptz not null default now());
      create table if not exists club.activity (id bigint generated always as identity primary key, at timestamptz not null default now(), who text not null, what text not null);
      create table if not exists club.salts (day date primary key, salt text not null);
      create table if not exists club.visits (
        id uuid primary key, at timestamptz not null default now(), visitor text not null, path text not null, source text not null default '',
        country text not null default '', region text not null default '', city text not null default '',
        device text not null default '', browser text not null default '', system text not null default '', language text not null default '',
        seconds integer not null default 0, member boolean not null default false
      );
      create index if not exists visits_at on club.visits (at);
      alter table club.users enable row level security; alter table club.sessions enable row level security; alter table club.links enable row level security;
      alter table club.attempts enable row level security; alter table club.content enable row level security; alter table club.revisions enable row level security;
      alter table club.events enable row level security; alter table club.media enable row level security; alter table club.activity enable row level security;
      alter table club.pages enable row level security; alter table club.page_versions enable row level security;
      alter table club.salts enable row level security; alter table club.visits enable row level security;
    `);
  });
}

/** True when the tables haven't been created yet. */
export const isMissingTable = (error: unknown) => ["42P01", "3F000"].includes((error as { code?: string })?.code ?? "");

export const log = (who: string, what: string) => db()`insert into club.activity (who, what) values (${who}, ${what})`;
