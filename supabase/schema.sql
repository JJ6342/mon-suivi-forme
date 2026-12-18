-- Mon suivi forme : à coller dans Supabase > SQL Editor, puis "Run".
-- L'appli lit et écrit uniquement côté serveur avec la clé service_role.
-- La sécurité au niveau des lignes (RLS) est activée sans aucune règle :
-- personne d'autre ne peut lire ces tables avec la clé publique.

create table if not exists activities (
  id           text primary key,          -- g-<garmin id>, s-<strava id>, m-<manuel>
  source       text not null,             -- garmin | strava | manuel
  day          date not null,
  start_local  text,
  start_utc    timestamptz,
  type         text,
  name         text,
  duration_sec integer,
  distance_m   real,
  avg_hr       real,
  calories     real,
  elevation_m  real,
  raw          jsonb,
  created_at   timestamptz default now()
);
create index if not exists activities_day on activities (day desc);

create table if not exists sleep (
  day          date primary key,          -- jour du réveil
  source       text,
  bed          text,
  wake         text,
  duration_min integer,
  deep_min     integer,
  light_min    integer,
  rem_min      integer,
  awake_min    integer,
  score        integer,                   -- score de sommeil Garmin
  quality      integer,                   -- ta note ressentie, 1 à 5
  rhr          integer,
  hrv          integer,
  raw          jsonb,
  updated_at   timestamptz default now()
);

create table if not exists dailies (
  day             date primary key,
  steps           integer,
  rhr             integer,
  calories        integer,
  active_calories integer,
  stress          integer,
  raw             jsonb,
  updated_at      timestamptz default now()
);

create table if not exists meals (
  id         uuid primary key default gen_random_uuid(),
  day        date not null,
  slot       text,
  name       text not null,
  kcal       integer not null default 0,
  protein    real,
  carbs      real,
  fat        real,
  created_at timestamptz default now()
);
create index if not exists meals_day on meals (day desc);

create table if not exists settings (
  key        text primary key,
  value      jsonb,
  updated_at timestamptz default now()
);

alter table activities enable row level security;
alter table sleep      enable row level security;
alter table dailies    enable row level security;
alter table meals      enable row level security;
alter table settings   enable row level security;
