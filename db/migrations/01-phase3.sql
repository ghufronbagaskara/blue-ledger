-- Phase 3 columns for an EXISTING database (fresh DBs get these from
-- db/init/02-schema.sql automatically). Idempotent — safe to re-run.
--   docker compose exec -T db psql -U bleledger bleledger < db/migrations/01-phase3.sql

alter table credits add column if not exists quantity numeric not null default 1;
alter table credits add column if not exists retired_at timestamptz;
alter table credits add column if not exists retired_by uuid references users(id);

alter table ledger_events add column if not exists seq bigserial;
alter table ledger_events add column if not exists payload jsonb;
create index if not exists ledger_events_seq_idx on ledger_events(seq);

create unique index if not exists credit_batches_project_vintage_uq
  on credit_batches(project_id, vintage_year);

alter table notifications add column if not exists created_at timestamptz not null default now();
