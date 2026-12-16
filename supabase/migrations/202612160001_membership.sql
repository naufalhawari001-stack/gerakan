-- Administrative membership module. No seed data and no public access.
create schema membership_private;
revoke all on schema membership_private from public, anon, authenticated;
create table public.membership_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  scope_prefix text check (scope_prefix is null or scope_prefix ~ '^[0-9]{2}([0-9]{2})?([0-9]{2})?$')
);
create table public.membership_districts (
  code text primary key check (code ~ '^[0-9]{6}$'),
  province_name text not null check (length(trim(province_name)) > 0),
  regency_name text not null check (length(trim(regency_name)) > 0),
  district_name text not null check (length(trim(district_name)) > 0)
);
create table public.membership_members (
  id uuid primary key default gen_random_uuid(),
  nik text not null unique check (nik ~ '^[0-9]{16}$'),
  full_name text not null check (length(trim(full_name)) between 1 and 200),
  whatsapp text check (whatsapp is null or whatsapp ~ '^\+?[0-9]{8,15}$'),
  birth_place text check (length(birth_place) <= 100),
  birth_date date check (birth_date is null or birth_date <= current_date),
  gender text check (gender in ('Laki-laki','Perempuan')),
  ktp_district_code text generated always as (substring(nik from 1 for 6)) stored,
  district_code text not null references public.membership_districts(code),
  domicile_status text not null check (domicile_status in ('same','different')),
  address text check (length(address) <= 500),
  rt text check (rt is null or rt ~ '^[0-9]{1,3}$'),
  rw text check (rw is null or rw ~ '^[0-9]{1,3}$'),
  village text check (length(village) <= 100),
  religion text check (religion in ('Islam','Kristen','Katolik','Hindu','Buddha','Konghucu','Kepercayaan lainnya')),
  marital_status text check (marital_status in ('Belum menikah','Menikah','Cerai hidup','Cerai mati')),
  family_card text check (family_card is null or family_card ~ '^[0-9]{16}$'),
  skip_photo boolean not null default false,
  old_card boolean not null default false,
  consent_recorded boolean not null check (consent_recorded),
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  check (domicile_status = 'different' or (address is null and rt is null and rw is null and village is null and religion is null and marital_status is null and family_card is null))
);
create index membership_members_district_idx on public.membership_members(district_code, created_at desc);
create table public.membership_audit (
  id bigint generated always as identity primary key,
  member_id uuid not null,
  actor uuid,
  action text not null check (action in ('INSERT','UPDATE','DELETE')),
  created_at timestamptz not null default now()
);
create function public.membership_is_admin() returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists (select 1 from public.membership_admins where user_id = (select auth.uid()));
$$;
create function public.membership_can_access(district text) returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists (select 1 from public.membership_admins where user_id = (select auth.uid()) and (scope_prefix is null or left(district, length(scope_prefix)) = scope_prefix));
$$;
create function membership_private.membership_audit_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    insert into public.membership_audit(member_id, actor, action) values (old.id, auth.uid(), tg_op);
    return old;
  end if;
  insert into public.membership_audit(member_id, actor, action) values (new.id, auth.uid(), tg_op);
  return new;
end;
$$;
create trigger membership_audit_trigger after insert or update or delete on public.membership_members for each row execute function membership_private.membership_audit_change();
alter table public.membership_admins enable row level security;
alter table public.membership_districts enable row level security;
alter table public.membership_members enable row level security;
alter table public.membership_audit enable row level security;
revoke all on public.membership_admins, public.membership_districts, public.membership_members, public.membership_audit from anon, authenticated;
revoke all on function public.membership_is_admin(), public.membership_can_access(text), membership_private.membership_audit_change() from public, anon, authenticated;
grant execute on function public.membership_is_admin(), public.membership_can_access(text) to authenticated;
grant select (user_id, scope_prefix) on public.membership_admins to authenticated;
create policy membership_admin_self_read on public.membership_admins for select to authenticated using (user_id = (select auth.uid()));
grant select on public.membership_districts to authenticated;
grant select on public.membership_members to authenticated;
grant insert (nik,full_name,whatsapp,birth_place,birth_date,gender,district_code,domicile_status,address,rt,rw,village,religion,marital_status,family_card,skip_photo,old_card,consent_recorded) on public.membership_members to authenticated;
create policy membership_reference_admin on public.membership_districts for select to authenticated using ((select public.membership_is_admin()));
create policy membership_read_scope on public.membership_members for select to authenticated using (public.membership_can_access(district_code));
create policy membership_insert_scope on public.membership_members for insert to authenticated with check (public.membership_can_access(district_code) and created_by = (select auth.uid()));
-- No UPDATE or DELETE until the corresponding reviewed workflows exist.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('membership-documents','membership-documents',false,5242880,array['image/jpeg','image/png','image/webp']);
create policy membership_document_read on storage.objects for select to authenticated using (
  bucket_id = 'membership-documents' and exists (select 1 from public.membership_members m where m.id::text = (storage.foldername(name))[1] and public.membership_can_access(m.district_code))
);
create policy membership_document_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'membership-documents' and array_length(storage.foldername(name),1)=1 and storage.filename(name) in ('self','ktp') and exists (select 1 from public.membership_members m where m.id::text = (storage.foldername(name))[1] and public.membership_can_access(m.district_code))
);
-- Existing document objects cannot be overwritten or deleted from the browser.
-- Only assigned DPC options in the admin's jurisdiction; KTP lookup uses the separate reference table.
create function public.membership_region_options(level_name text, parent_code text default '')
returns table(code text, name text) language sql stable security invoker set search_path = '' as $$
  select distinct left(d.code, case level_name when 'province' then 2 when 'regency' then 4 else 6 end),
    case level_name when 'province' then d.province_name when 'regency' then d.regency_name else d.district_name end
  from public.membership_districts d
  where public.membership_can_access(d.code) and (
    (level_name='province' and parent_code='') or
    (level_name='regency' and parent_code ~ '^[0-9]{2}$' and left(d.code,2)=parent_code) or
    (level_name='district' and parent_code ~ '^[0-9]{4}$' and left(d.code,4)=parent_code))
  order by 2,1;
$$;
revoke all on function public.membership_region_options(text,text) from public, anon, authenticated;
grant execute on function public.membership_region_options(text,text) to authenticated;
create function public.membership_list(page_offset integer default 0)
returns table(id uuid, full_name text, nik_last4 text, district_name text, regency_name text, old_card boolean, photo_self boolean, photo_ktp boolean, created_at timestamptz)
language sql stable security invoker set search_path = '' as $$
  select m.id, m.full_name, right(m.nik,4), d.district_name,d.regency_name,m.old_card,
  exists(select 1 from storage.objects o where o.bucket_id='membership-documents' and o.name=m.id::text||'/self'),
  exists(select 1 from storage.objects o where o.bucket_id='membership-documents' and o.name=m.id::text||'/ktp'), m.created_at
  from public.membership_members m join public.membership_districts d on d.code=m.district_code
  order by m.created_at desc,m.id limit 25 offset greatest(coalesce(page_offset,0),0);
$$;
revoke all on function public.membership_list(integer) from public, anon, authenticated;
grant execute on function public.membership_list(integer) to authenticated;
-- A permissive policy belonging to a different app/bucket must not expose this bucket.
create policy membership_documents_anon_guard on storage.objects as restrictive for all to anon
using (bucket_id <> 'membership-documents') with check (bucket_id <> 'membership-documents');
create policy membership_documents_read_guard on storage.objects as restrictive for select to authenticated using (
 bucket_id <> 'membership-documents' or exists(select 1 from public.membership_members m where m.id::text=(storage.foldername(name))[1] and public.membership_can_access(m.district_code))
);
create policy membership_documents_insert_guard on storage.objects as restrictive for insert to authenticated with check (
 bucket_id <> 'membership-documents' or (array_length(storage.foldername(name),1)=1 and storage.filename(name) in ('self','ktp') and exists(select 1 from public.membership_members m where m.id::text=(storage.foldername(name))[1] and public.membership_can_access(m.district_code)))
);
create policy membership_documents_update_guard on storage.objects as restrictive for update to authenticated
using (bucket_id <> 'membership-documents') with check (bucket_id <> 'membership-documents');
create policy membership_documents_delete_guard on storage.objects as restrictive for delete to authenticated
using (bucket_id <> 'membership-documents');
