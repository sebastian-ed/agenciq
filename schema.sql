-- Agency Feedback Intelligence · Supabase schema
-- Ejecutar completo en SQL Editor de un proyecto nuevo.
-- No requiere service_role en frontend. La app usa solamente anon/public key.

create extension if not exists pgcrypto;

-- AGENCIAS
create table if not exists public.agencies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  segment text,
  public_contact_email text,
  public_survey_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- PERFILES PRIVADOS
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  agency_id uuid not null references public.agencies(id) on delete cascade,
  role text not null default 'admin' check (role in ('admin','analyst')),
  created_at timestamptz not null default now()
);

-- DISEÑO DE ENCUESTA POR AGENCIA
create table if not exists public.survey_schemas (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  schema_json jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_survey_schemas_agency_id on public.survey_schemas(agency_id);

-- RESPUESTAS PÚBLICAS DE ENCUESTA
create table if not exists public.survey_responses (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  submitted_at timestamptz not null default now(),
  source text default 'public_survey',

  -- Campos base que alimentan KPIs y hallazgos.
  travel_stage text not null,
  customer_type text not null,
  trip_type text not null,
  service_quality integer not null check (service_quality between 1 and 5),
  communication_quality integer not null check (communication_quality between 1 and 5),
  trust_score integer not null check (trust_score between 1 and 5),
  effort_score integer not null check (effort_score between 1 and 5),
  nps integer not null check (nps between 0 and 10),
  main_friction text not null,
  improvement_area text not null,
  product_interest text not null,
  price_sensitivity text not null,
  open_feedback text,

  -- Campos agregados desde el editor de encuesta.
  custom_fields jsonb not null default '{}'::jsonb
);

create index if not exists idx_survey_responses_agency_id on public.survey_responses(agency_id);
create index if not exists idx_survey_responses_submitted_at on public.survey_responses(submitted_at);
create index if not exists idx_survey_responses_product_interest on public.survey_responses(product_interest);
create index if not exists idx_survey_responses_travel_stage on public.survey_responses(travel_stage);

-- HELPERS
create or replace function public.current_agency_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select agency_id from public.profiles where id = auth.uid()
$$;

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_agencies_updated_at on public.agencies;
create trigger set_agencies_updated_at
before update on public.agencies
for each row execute procedure public.set_updated_at();

-- Alta automática: crea agencia + perfil al registrarse desde la app.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_agency_id uuid;
  agency_name text;
  agency_slug text;
begin
  agency_name := coalesce(nullif(new.raw_user_meta_data->>'agency_name', ''), 'Agencia sin nombre');
  agency_slug := coalesce(nullif(new.raw_user_meta_data->>'agency_slug', ''), replace(split_part(new.email, '@', 1), '.', '-'));
  agency_slug := lower(regexp_replace(agency_slug, '[^a-z0-9-]+', '-', 'g'));
  agency_slug := trim(both '-' from agency_slug);

  insert into public.agencies (name, slug, public_contact_email)
  values (agency_name, agency_slug, new.email)
  returning id into new_agency_id;

  insert into public.profiles (id, agency_id, role)
  values (new.id, new_agency_id, 'admin');

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- RLS
alter table public.agencies enable row level security;
alter table public.profiles enable row level security;
alter table public.survey_schemas enable row level security;
alter table public.survey_responses enable row level security;

-- AGENCIES
-- Público: sólo puede leer agencias con encuesta habilitada, necesario para resolver slug público.
drop policy if exists "public read enabled agencies" on public.agencies;
create policy "public read enabled agencies"
on public.agencies
for select
using (public_survey_enabled = true or id = public.current_agency_id());

-- Admin: actualizar su propia agencia.
drop policy if exists "admin update own agency" on public.agencies;
create policy "admin update own agency"
on public.agencies
for update
using (id = public.current_agency_id() and public.current_user_role() = 'admin')
with check (id = public.current_agency_id() and public.current_user_role() = 'admin');

-- PROFILES
drop policy if exists "read own profile" on public.profiles;
create policy "read own profile"
on public.profiles
for select
using (id = auth.uid());

-- SURVEY SCHEMAS
-- Público: puede leer el schema de una agencia con encuesta habilitada.
drop policy if exists "public read enabled survey schema" on public.survey_schemas;
create policy "public read enabled survey schema"
on public.survey_schemas
for select
using (
  agency_id = public.current_agency_id()
  or exists (
    select 1 from public.agencies a
    where a.id = survey_schemas.agency_id
      and a.public_survey_enabled = true
  )
);

-- Admin: insertar/actualizar/eliminar su schema.
drop policy if exists "admin insert own survey schema" on public.survey_schemas;
create policy "admin insert own survey schema"
on public.survey_schemas
for insert
with check (agency_id = public.current_agency_id() and public.current_user_role() = 'admin');

drop policy if exists "admin update own survey schema" on public.survey_schemas;
create policy "admin update own survey schema"
on public.survey_schemas
for update
using (agency_id = public.current_agency_id() and public.current_user_role() = 'admin')
with check (agency_id = public.current_agency_id() and public.current_user_role() = 'admin');

drop policy if exists "admin delete own survey schema" on public.survey_schemas;
create policy "admin delete own survey schema"
on public.survey_schemas
for delete
using (agency_id = public.current_agency_id() and public.current_user_role() = 'admin');

-- SURVEY RESPONSES
-- Público: puede insertar respuestas sólo si la encuesta pública de esa agencia está habilitada.
drop policy if exists "public insert enabled agency responses" on public.survey_responses;
create policy "public insert enabled agency responses"
on public.survey_responses
for insert
with check (
  exists (
    select 1 from public.agencies a
    where a.id = survey_responses.agency_id
      and a.public_survey_enabled = true
  )
);

-- Privado: admin/analyst pueden leer respuestas de su agencia.
drop policy if exists "read own agency responses" on public.survey_responses;
create policy "read own agency responses"
on public.survey_responses
for select
using (agency_id = public.current_agency_id());

-- Admin: puede borrar respuestas de su agencia si necesita depurar datos.
drop policy if exists "admin delete own agency responses" on public.survey_responses;
create policy "admin delete own agency responses"
on public.survey_responses
for delete
using (agency_id = public.current_agency_id() and public.current_user_role() = 'admin');

-- Permisos base para roles Supabase.
grant usage on schema public to anon, authenticated;
grant select on public.agencies to anon, authenticated;
grant select on public.survey_schemas to anon, authenticated;
grant insert on public.survey_responses to anon, authenticated;
grant select, insert, update, delete on public.survey_responses to authenticated;
grant select, insert, update, delete on public.survey_schemas to authenticated;
grant select, update on public.agencies to authenticated;
grant select on public.profiles to authenticated;
