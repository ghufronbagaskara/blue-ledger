-- BlueLedger schema (PRD §8). Postgres 16 + PostGIS + pgvector.

-- Identity & roles
create table users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password_hash text not null,
  role text not null check (role in ('community','buyer','verifier','admin')),
  locale text not null default 'id',
  created_at timestamptz not null default now()
);
create table organizations (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('community','buyer')),
  name text not null,
  sector text,
  kyc_status text not null default 'pending',
  owner_id uuid references users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table profiles (
  user_id uuid primary key references users(id) on delete cascade,
  display_name text,
  phone text,
  photo_url text,
  prefs jsonb not null default '{}'::jsonb
);
create table wallets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references users(id) on delete cascade,
  balance numeric not null default 0,
  currency text not null default 'IDR'
);

-- Projects & geospatial
create table projects (
  id uuid primary key default gen_random_uuid(),
  owner_org_id uuid references organizations(id) on delete cascade,
  name text not null,
  description text,
  activity_type text check (activity_type in ('konservasi','restorasi','penanaman')),
  species text[] not null default '{}',
  status text not null default 'draft'
    check (status in ('draft','submitted','under_review','verified','active','monitoring','retired','rejected')),
  start_date date,
  methodology text,
  confidence_level text,
  price_per_tco2e numeric,
  created_at timestamptz not null default now()
);
create table project_geometries (
  project_id uuid primary key references projects(id) on delete cascade,
  boundary geometry(Polygon,4326),
  area_ha numeric
);
create table project_evidences (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  type text,
  url text,
  gps geometry(Point,4326),
  exif jsonb,
  captured_at timestamptz
);

-- MRV
create table mrv_runs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  run_at timestamptz not null default now(),
  source text,
  period_start date,
  period_end date
);
create table mrv_results (
  id uuid primary key default gen_random_uuid(),
  mrv_run_id uuid references mrv_runs(id) on delete cascade,
  mangrove_area_ha numeric,
  ndvi_mean numeric,
  health_class text,
  tco2e numeric,
  tco2e_low numeric,
  tco2e_high numeric,
  model_version text,
  metrics jsonb
);
create table mrv_timeseries (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  date date not null,
  area_ha numeric,
  ndvi_mean numeric
);
create table mrv_alerts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  type text,
  severity text,
  delta numeric,
  detected_at timestamptz not null default now(),
  status text not null default 'open'
);
create table satellite_tiles (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  date date,
  asset_url text,
  kind text
);

-- Credits & registry (ledger)
create table credit_batches (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  vintage_year int,
  tco2e numeric,
  buffer_pct numeric not null default 15,
  issuable_credits numeric,
  methodology text,
  issued_at timestamptz not null default now(),
  hash text,
  onchain_tx text
);
create table credits (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid references credit_batches(id) on delete cascade,
  serial text unique not null,
  status text not null default 'available'
    check (status in ('available','reserved','sold','retired')),
  quantity numeric not null default 1,
  price numeric,
  owner_id uuid references users(id),
  retired_at timestamptz,
  retired_by uuid references users(id)
);
-- One issuance per (project, vintage): the anti double-count guard.
create unique index on credit_batches(project_id, vintage_year);
-- Append-only hash-chain. `seq` gives the strict order the chain is hashed in.
create table ledger_events (
  id uuid primary key default gen_random_uuid(),
  seq bigserial,
  entity_type text,
  entity_id uuid,
  action text,
  actor_id uuid references users(id),
  hash text,
  prev_hash text,
  payload jsonb,
  created_at timestamptz not null default now()
);
create index on ledger_events(seq);

-- Marketplace
create table listings (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid references credit_batches(id) on delete cascade,
  price_per_tco2e numeric,
  available_qty numeric,
  pricing_model text not null default 'fixed'
);
create table orders (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid references users(id),
  total numeric,
  status text not null default 'pending',
  payment_ref text,
  created_at timestamptz not null default now()
);
create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id) on delete cascade,
  credit_id uuid references credits(id),
  price numeric
);
create table certificates (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id) on delete cascade,
  credit_id uuid references credits(id),
  type text check (type in ('purchase','retirement')),
  pdf_url text,
  serial text,
  hash text,
  created_at timestamptz not null default now()
);
create table reviews (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  buyer_id uuid references users(id),
  rating int,
  comment text
);

-- Empowerment & gamification
create table payouts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references organizations(id) on delete cascade,
  amount numeric,
  status text not null default 'pending',
  method text,
  requested_at timestamptz not null default now()
);
create table missions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  type text,
  target numeric,
  reward_points int,
  status text not null default 'active'
);
create table mission_progress (
  id uuid primary key default gen_random_uuid(),
  mission_id uuid references missions(id) on delete cascade,
  value numeric,
  completed_at timestamptz
);
create table badges (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references users(id) on delete cascade,
  code text,
  awarded_at timestamptz not null default now()
);

-- AI / RAG
create table embeddings (
  id uuid primary key default gen_random_uuid(),
  source_type text,
  source_id uuid,
  embedding vector(768),
  content text
);
create table ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  context text,
  messages jsonb not null default '[]'::jsonb
);

-- System
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  channel text,
  type text,
  payload jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references users(id),
  action text,
  entity text,
  meta jsonb,
  created_at timestamptz not null default now()
);
create table methodology_configs (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  carbon_factors jsonb,
  buffer_pct numeric,
  thresholds jsonb
);

-- Indexes
create index on projects(status);
create index on credits(status);
create index on project_geometries using gist(boundary);
create index on project_evidences using gist(gps);
create index on embeddings using ivfflat (embedding vector_cosine_ops) with (lists = 100);

-- Default methodology (Tier-1 IPCC-ish blue carbon factors; configurable by admin)
insert into methodology_configs(key, carbon_factors, buffer_pct, thresholds) values
('default',
 '{"agb_t_per_ha": 120, "bgb_ratio": 0.49, "soc_t_per_ha": 250, "co2_ratio": 3.67}'::jsonb,
 15,
 '{"deforestation_pct": 5, "health_healthy": 0.6, "health_degraded": 0.35}'::jsonb);
