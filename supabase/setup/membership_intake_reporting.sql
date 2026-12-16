-- Statistical reporting and operational audit, no approval workflow.
create function public.membership_intake_summary()
returns table(code text,district_name text,received bigint)
language sql stable security invoker set search_path='' as $$
 select d.code,d.district_name,count(a.id)
 from public.membership_districts d left join public.membership_applications a on a.district_code=d.code
 where public.membership_can_access(d.code)
 group by d.code,d.district_name order by d.district_name,d.code
$$;
revoke all on function public.membership_intake_summary() from public,anon,authenticated;
grant execute on function public.membership_intake_summary() to authenticated;

create table public.membership_admin_activity(
 id uuid primary key default gen_random_uuid(),
 actor uuid default auth.uid() references auth.users(id) on delete set null,
 scope_prefix text check(scope_prefix is null or scope_prefix ~ '^[0-9]{2}([0-9]{2})?([0-9]{2})?$'),
 event_type text not null check(event_type in ('LOGIN','EXPORT_STATISTICS')),
 created_at timestamptz not null default now()
);
create index membership_admin_activity_scope_idx on public.membership_admin_activity(scope_prefix,created_at desc);
alter table public.membership_admin_activity enable row level security;
revoke all on public.membership_admin_activity from anon,authenticated;
grant select on public.membership_admin_activity to authenticated;
grant insert(scope_prefix,event_type) on public.membership_admin_activity to authenticated;
create policy admin_activity_read on public.membership_admin_activity for select to authenticated using (
 exists(select 1 from public.membership_admins m where m.user_id=(select auth.uid()) and (m.scope_prefix is null or (membership_admin_activity.scope_prefix is not null and left(membership_admin_activity.scope_prefix,length(m.scope_prefix))=m.scope_prefix)))
);
create policy admin_activity_insert on public.membership_admin_activity for insert to authenticated with check (
 actor=(select auth.uid()) and exists(select 1 from public.membership_admins m where m.user_id=(select auth.uid()) and m.scope_prefix is not distinct from membership_admin_activity.scope_prefix)
);
create function public.membership_record_activity(action_name text) returns void
language plpgsql security invoker set search_path='' as $$
begin
 if action_name not in ('LOGIN','EXPORT_STATISTICS') then raise exception 'Invalid event';end if;
 if not public.membership_is_admin() then raise exception 'Not authorized';end if;
 insert into public.membership_admin_activity(scope_prefix,event_type)
 select m.scope_prefix,action_name from public.membership_admins m where m.user_id=(select auth.uid());
end $$;
revoke all on function public.membership_record_activity(text) from public,anon,authenticated;
grant execute on function public.membership_record_activity(text) to authenticated;
