-- Apply once to the dedicated membership database after review.
create table public.membership_applications (
  like public.membership_members including defaults including constraints including generated,
  primary key(id),
  unique(created_by),
  foreign key (created_by) references auth.users(id) on delete restrict,
  foreign key (district_code) references public.membership_districts(code),
  check (left(district_code,4)='3302')
);
create index membership_applications_district_idx on public.membership_applications(district_code,created_at desc);
alter table public.membership_applications enable row level security;
revoke all on public.membership_applications from anon, authenticated;
grant select on public.membership_applications to authenticated;
grant insert (nik,full_name,whatsapp,birth_place,birth_date,gender,district_code,domicile_status,address,rt,rw,village,religion,marital_status,family_card,skip_photo,old_card,consent_recorded) on public.membership_applications to authenticated;
-- Anonymous Auth accounts cannot apply. Email confirmation must be enabled in Auth settings.
create policy application_owner_or_admin on public.membership_applications for select to authenticated using (
  created_by=(select auth.uid()) or public.membership_can_access(district_code)
);
create policy application_self_insert on public.membership_applications for insert to authenticated with check (
  created_by=(select auth.uid()) and coalesce((select auth.jwt())->>'email','') <> ''
  and coalesce((select auth.jwt())->>'is_anonymous','false')='false'
);
-- Public geography only, not member data.
create policy registration_reference on public.membership_districts for select to authenticated using (
  left(code,4)='3302' and coalesce((select auth.jwt())->>'email','') <> ''
  and coalesce((select auth.jwt())->>'is_anonymous','false')='false'
);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('membership-applications','membership-applications',false,5242880,array['image/jpeg','image/png','image/webp']);
create policy application_document_read on storage.objects for select to authenticated using (
  bucket_id='membership-applications' and exists(select 1 from public.membership_applications a where a.id::text=(storage.foldername(name))[1] and (a.created_by=(select auth.uid()) or public.membership_can_access(a.district_code)))
);
create policy application_document_insert on storage.objects for insert to authenticated with check (
  bucket_id='membership-applications' and array_length(storage.foldername(name),1)=1 and storage.filename(name) in ('self','ktp') and exists(select 1 from public.membership_applications a where a.id::text=(storage.foldername(name))[1] and a.created_by=(select auth.uid()))
);
create policy application_document_anon_guard on storage.objects as restrictive for all to anon using (bucket_id<>'membership-applications') with check(bucket_id<>'membership-applications');
create policy application_document_read_guard on storage.objects as restrictive for select to authenticated using (
  bucket_id<>'membership-applications' or exists(select 1 from public.membership_applications a where a.id::text=(storage.foldername(name))[1] and (a.created_by=(select auth.uid()) or public.membership_can_access(a.district_code)))
);
create policy application_document_insert_guard on storage.objects as restrictive for insert to authenticated with check (
  bucket_id<>'membership-applications' or (array_length(storage.foldername(name),1)=1 and storage.filename(name) in ('self','ktp') and exists(select 1 from public.membership_applications a where a.id::text=(storage.foldername(name))[1] and a.created_by=(select auth.uid())))
);
create policy application_document_no_update on storage.objects as restrictive for update to authenticated using(bucket_id<>'membership-applications') with check(bucket_id<>'membership-applications');
create policy application_document_no_delete on storage.objects as restrictive for delete to authenticated using(bucket_id<>'membership-applications');
