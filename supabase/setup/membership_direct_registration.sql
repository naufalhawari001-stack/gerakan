-- Public intake without applicant accounts. Only the privileged Edge Function writes submissions.
alter table public.membership_applications alter column created_by drop not null;
drop policy application_self_insert on public.membership_applications;
drop policy application_owner_or_admin on public.membership_applications;
create policy application_admin_read on public.membership_applications for select to authenticated using (public.membership_can_access(district_code));
revoke insert on public.membership_applications from authenticated;
revoke insert (nik,full_name,whatsapp,birth_place,birth_date,gender,district_code,domicile_status,address,rt,rw,village,religion,marital_status,family_card,skip_photo,old_card,consent_recorded) on public.membership_applications from authenticated;
grant insert,select,delete on public.membership_applications to service_role;
drop policy registration_reference on public.membership_districts;
drop policy application_document_read on storage.objects;
drop policy application_document_insert on storage.objects;
drop policy application_document_read_guard on storage.objects;
drop policy application_document_insert_guard on storage.objects;
create policy application_document_admin_read on storage.objects for select to authenticated using (bucket_id='membership-applications' and exists(select 1 from public.membership_applications a where a.id::text=(storage.foldername(name))[1] and public.membership_can_access(a.district_code)));
create policy application_document_admin_read_guard on storage.objects as restrictive for select to authenticated using (bucket_id<>'membership-applications' or exists(select 1 from public.membership_applications a where a.id::text=(storage.foldername(name))[1] and public.membership_can_access(a.district_code)));
create policy application_document_no_client_insert on storage.objects as restrictive for insert to authenticated with check (bucket_id<>'membership-applications');
create table membership_private.registration_rate(bucket text not null, hour timestamptz not null, hits integer not null default 1, primary key(bucket,hour));
alter table membership_private.registration_rate enable row level security;
grant usage on schema membership_private to service_role;
grant select,insert,update,delete on membership_private.registration_rate to service_role;
create function public.membership_registration_rate(client_hash text) returns boolean
language plpgsql security invoker set search_path='' as $$
declare window_start timestamptz:=date_trunc('hour',now()); n integer;
begin
  delete from membership_private.registration_rate where hour < window_start-interval '24 hours';
  insert into membership_private.registration_rate(bucket,hour) values('global',window_start)
  on conflict(bucket,hour) do update set hits=membership_private.registration_rate.hits+1 where membership_private.registration_rate.hits<100 returning hits into n;
  if n is null then return false; end if;
  if client_hash is null then return true; end if;
  if client_hash !~ '^[a-f0-9]{64}$' then return false; end if;
  n:=null;
  insert into membership_private.registration_rate(bucket,hour) values(client_hash,window_start)
  on conflict(bucket,hour) do update set hits=membership_private.registration_rate.hits+1 where membership_private.registration_rate.hits<8 returning hits into n;
  return n is not null;
end $$;
revoke all on function public.membership_registration_rate(text) from public,anon,authenticated;
grant execute on function public.membership_registration_rate(text) to service_role;
