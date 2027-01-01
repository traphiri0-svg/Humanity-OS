-- HUMANITY OS / IMPACTLINK ONE — initial PostgreSQL schema
-- Apply only to a fresh Supabase project. Review with a security engineer before production.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  preferred_language text not null default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organisations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  organisation_type text not null check (organisation_type in ('ngo','business','government','community_group','service_provider','other')),
  country_code char(2) not null default 'ZA',
  region text,
  verification_status text not null default 'pending' check (verification_status in ('pending','in_review','verified','rejected','suspended')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organisation_members (
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  member_role text not null default 'member' check (member_role in ('owner','admin','member','reviewer')),
  created_at timestamptz not null default now(),
  primary key (organisation_id, user_id)
);

create or replace function public.is_org_member(org_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.organisation_members m where m.organisation_id = org_id and m.user_id = auth.uid()) $$;

create or replace function public.is_org_admin(org_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.organisation_members m where m.organisation_id = org_id and m.user_id = auth.uid() and m.member_role in ('owner','admin','reviewer')) $$;

create table if not exists public.needs (
  id uuid primary key default gen_random_uuid(),
  reference_code text unique not null,
  organisation_id uuid not null references public.organisations(id),
  mission text not null check (mission in ('essential_resources','employment','disaster_response')),
  title text not null,
  description text not null,
  general_location text not null,
  country_code char(2) not null default 'ZA',
  quantity_label text,
  priority text not null default 'medium' check (priority in ('low','medium','high','urgent')),
  status text not null default 'open' check (status in ('open','matching','assigned','evidence_submitted','under_review','verified','disputed','closed','cancelled')),
  visibility text not null default 'network' check (visibility in ('network','private')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id),
  resource_type text not null check (resource_type in ('goods','funding','skills','labour','transport','shelter','equipment','other')),
  title text not null,
  description text,
  quantity_label text,
  general_location text not null,
  availability_status text not null default 'available' check (availability_status in ('available','reserved','allocated','unavailable')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  need_id uuid not null references public.needs(id) on delete cascade,
  resource_id uuid not null references public.resources(id),
  proposed_by uuid not null references auth.users(id),
  match_status text not null default 'proposed' check (match_status in ('proposed','accepted','rejected','withdrawn','fulfilled')),
  rationale text,
  created_at timestamptz not null default now(),
  unique (need_id, resource_id)
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  need_id uuid not null references public.needs(id) on delete cascade,
  assigned_organisation_id uuid references public.organisations(id),
  assigned_to uuid references auth.users(id),
  title text not null,
  instructions text,
  assignment_status text not null default 'assigned' check (assignment_status in ('assigned','in_progress','submitted','accepted','rejected','cancelled')),
  due_at timestamptz,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.evidence (
  id uuid primary key default gen_random_uuid(),
  need_id uuid not null references public.needs(id) on delete cascade,
  assignment_id uuid references public.assignments(id) on delete set null,
  submitted_by uuid not null references auth.users(id),
  evidence_type text not null check (evidence_type in ('document','receipt','signature','partner_confirmation','delivery_record','other')),
  storage_object_path text,
  description text not null,
  captured_at timestamptz,
  review_status text not null default 'submitted' check (review_status in ('submitted','accepted','rejected','disputed')),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.outcomes (
  id uuid primary key default gen_random_uuid(),
  need_id uuid not null references public.needs(id) on delete cascade,
  outcome_summary text not null,
  outcome_status text not null default 'claimed' check (outcome_status in ('claimed','documented','corroborated','verified','disputed','reversed')),
  verification_method text,
  verified_by uuid references auth.users(id),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.disputes (
  id uuid primary key default gen_random_uuid(),
  need_id uuid not null references public.needs(id) on delete cascade,
  evidence_id uuid references public.evidence(id) on delete set null,
  raised_by uuid not null references auth.users(id),
  reason text not null,
  dispute_status text not null default 'open' check (dispute_status in ('open','investigating','resolved','dismissed')),
  resolution text,
  resolved_by uuid references auth.users(id),
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_events (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id),
  organisation_id uuid references public.organisations(id),
  entity_type text not null,
  entity_id uuid,
  action text not null,
  event_summary text not null,
  created_at timestamptz not null default now()
);

create index if not exists needs_mission_status_idx on public.needs(mission, status, created_at desc);
create index if not exists needs_org_idx on public.needs(organisation_id);
create index if not exists resources_org_status_idx on public.resources(organisation_id, availability_status);
create index if not exists evidence_need_idx on public.evidence(need_id, created_at desc);
create index if not exists assignments_need_idx on public.assignments(need_id, assignment_status);
create index if not exists audit_entity_idx on public.audit_events(entity_type, entity_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.organisations enable row level security;
alter table public.organisation_members enable row level security;
alter table public.needs enable row level security;
alter table public.resources enable row level security;
alter table public.matches enable row level security;
alter table public.assignments enable row level security;
alter table public.evidence enable row level security;
alter table public.outcomes enable row level security;
alter table public.disputes enable row level security;
alter table public.audit_events enable row level security;

create policy "profiles_select_self" on public.profiles for select to authenticated using (id = auth.uid());
create policy "profiles_insert_self" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "profiles_update_self" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "organisations_select_member" on public.organisations for select to authenticated using (public.is_org_member(id));
create policy "organisations_insert_creator" on public.organisations for insert to authenticated with check (created_by = auth.uid());
create policy "organisations_update_admin" on public.organisations for update to authenticated using (public.is_org_admin(id)) with check (public.is_org_admin(id));

create policy "members_select_same_org" on public.organisation_members for select to authenticated using (public.is_org_member(organisation_id));
create policy "members_insert_admin" on public.organisation_members for insert to authenticated with check (public.is_org_admin(organisation_id));
create policy "members_delete_admin" on public.organisation_members for delete to authenticated using (public.is_org_admin(organisation_id));

create policy "needs_select_network_or_member" on public.needs for select to authenticated using ((visibility = 'network' and status <> 'cancelled') or public.is_org_member(organisation_id));
create policy "needs_insert_member" on public.needs for insert to authenticated with check (created_by = auth.uid() and public.is_org_member(organisation_id));
create policy "needs_update_admin" on public.needs for update to authenticated using (public.is_org_admin(organisation_id)) with check (public.is_org_admin(organisation_id));

create policy "resources_select_network_or_member" on public.resources for select to authenticated using (public.is_org_member(organisation_id) or availability_status = 'available');
create policy "resources_insert_member" on public.resources for insert to authenticated with check (created_by = auth.uid() and public.is_org_member(organisation_id));
create policy "resources_update_admin" on public.resources for update to authenticated using (public.is_org_admin(organisation_id)) with check (public.is_org_admin(organisation_id));

create policy "matches_select_participants" on public.matches for select to authenticated using (exists(select 1 from public.needs n where n.id = need_id and public.is_org_member(n.organisation_id)) or exists(select 1 from public.resources r where r.id = resource_id and public.is_org_member(r.organisation_id)));
create policy "matches_insert_authenticated" on public.matches for insert to authenticated with check (proposed_by = auth.uid() and (exists(select 1 from public.needs n where n.id = need_id and public.is_org_member(n.organisation_id)) or exists(select 1 from public.resources r where r.id = resource_id and public.is_org_member(r.organisation_id))));
create policy "matches_update_participants" on public.matches for update to authenticated using (exists(select 1 from public.needs n where n.id = need_id and public.is_org_member(n.organisation_id)) or exists(select 1 from public.resources r where r.id = resource_id and public.is_org_member(r.organisation_id))) with check (exists(select 1 from public.needs n where n.id = need_id and public.is_org_member(n.organisation_id)) or exists(select 1 from public.resources r where r.id = resource_id and public.is_org_member(r.organisation_id)));

create policy "assignments_select_need_members" on public.assignments for select to authenticated using (exists(select 1 from public.needs n where n.id = need_id and public.is_org_member(n.organisation_id)) or assigned_to = auth.uid());
create policy "assignments_insert_need_admin" on public.assignments for insert to authenticated with check (created_by = auth.uid() and exists(select 1 from public.needs n where n.id = need_id and public.is_org_admin(n.organisation_id)));
create policy "assignments_update_need_admin_or_assignee" on public.assignments for update to authenticated using (assigned_to = auth.uid() or exists(select 1 from public.needs n where n.id = need_id and public.is_org_admin(n.organisation_id))) with check (assigned_to = auth.uid() or exists(select 1 from public.needs n where n.id = need_id and public.is_org_admin(n.organisation_id)));

create policy "evidence_select_need_members" on public.evidence for select to authenticated using (exists(select 1 from public.needs n where n.id = need_id and public.is_org_member(n.organisation_id)) or submitted_by = auth.uid());
create policy "evidence_insert_submitter" on public.evidence for insert to authenticated with check (submitted_by = auth.uid() and exists(select 1 from public.needs n where n.id = need_id and (public.is_org_member(n.organisation_id) or exists(select 1 from public.assignments a where a.need_id = n.id and a.assigned_to = auth.uid()))));
create policy "evidence_review_admin" on public.evidence for update to authenticated using (exists(select 1 from public.needs n where n.id = need_id and public.is_org_admin(n.organisation_id))) with check (exists(select 1 from public.needs n where n.id = need_id and public.is_org_admin(n.organisation_id)));

create policy "outcomes_select_need_members" on public.outcomes for select to authenticated using (exists(select 1 from public.needs n where n.id = need_id and public.is_org_member(n.organisation_id)));
create policy "outcomes_insert_admin" on public.outcomes for insert to authenticated with check (verified_by is null and exists(select 1 from public.needs n where n.id = need_id and public.is_org_admin(n.organisation_id)));
create policy "outcomes_update_admin" on public.outcomes for update to authenticated using (exists(select 1 from public.needs n where n.id = need_id and public.is_org_admin(n.organisation_id))) with check (exists(select 1 from public.needs n where n.id = need_id and public.is_org_admin(n.organisation_id)));

create policy "disputes_select_need_members" on public.disputes for select to authenticated using (exists(select 1 from public.needs n where n.id = need_id and public.is_org_member(n.organisation_id)) or raised_by = auth.uid());
create policy "disputes_insert_participant" on public.disputes for insert to authenticated with check (raised_by = auth.uid() and (exists(select 1 from public.needs n where n.id = need_id and public.is_org_member(n.organisation_id)) or exists(select 1 from public.assignments a where a.need_id = need_id and a.assigned_to = auth.uid())));
create policy "disputes_update_admin" on public.disputes for update to authenticated using (exists(select 1 from public.needs n where n.id = need_id and public.is_org_admin(n.organisation_id))) with check (exists(select 1 from public.needs n where n.id = need_id and public.is_org_admin(n.organisation_id)));

create policy "audit_select_org_admin" on public.audit_events for select to authenticated using (organisation_id is not null and public.is_org_admin(organisation_id));
create policy "audit_insert_org_member" on public.audit_events for insert to authenticated with check (actor_id = auth.uid() and (organisation_id is null or public.is_org_member(organisation_id)));

-- NOTE: production should add immutable audit-write functions/triggers, storage bucket policies,
-- invitation flows, reviewer separation-of-duties, rate limits, retention/deletion rules,
-- tenant-isolation tests, and a formal privacy impact assessment before real data is used.
