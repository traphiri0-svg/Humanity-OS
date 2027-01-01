-- HUMANITY OS: safely bootstrap the first organisation and its owner membership.
-- Apply this migration AFTER the existing schema.sql in the Supabase SQL Editor.
-- The authenticated caller becomes the owner of the organisation they create.

create or replace function public.create_organisation_with_owner(
  p_name text,
  p_type text,
  p_region text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_org_id uuid;
begin
  if v_user_id is null then
    raise exception 'You must be signed in to create an organisation';
  end if;
  if nullif(trim(p_name), '') is null then
    raise exception 'Organisation name is required';
  end if;
  if p_type not in ('ngo','business','government','community_group','service_provider','other') then
    raise exception 'Invalid organisation type';
  end if;

  insert into public.organisations (name, organisation_type, region, created_by)
  values (trim(p_name), p_type, nullif(trim(p_region), ''), v_user_id)
  returning id into v_org_id;

  insert into public.organisation_members (organisation_id, user_id, member_role)
  values (v_org_id, v_user_id, 'owner');

  return v_org_id;
end;
$$;

revoke all on function public.create_organisation_with_owner(text, text, text) from public;
grant execute on function public.create_organisation_with_owner(text, text, text) to authenticated;
