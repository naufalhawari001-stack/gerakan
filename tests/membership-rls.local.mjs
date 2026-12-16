// Local PostgreSQL simulation; synthetic users/regions and minimal auth/storage stand-ins.
// Run with @electric-sql/pglite installed temporarily. Does not connect to Supabase.
import { PGlite } from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const db = new PGlite();
await db.exec(`create role anon; create role authenticated; create schema auth; create schema storage;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema auth, storage to anon,authenticated; grant execute on function auth.uid() to anon,authenticated;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text references storage.buckets(id),name text not null,unique(bucket_id,name));
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name,'/'))[1:cardinality(string_to_array(name,'/'))-1] $$;
create function storage.filename(name text) returns text language sql immutable as $$ select (string_to_array(name,'/'))[cardinality(string_to_array(name,'/'))] $$;
alter table storage.objects enable row level security; grant select,insert,update,delete on storage.objects to anon,authenticated;
create policy simulated_broad_policy on storage.objects for all to anon,authenticated using(true) with check(true);
`);
await db.exec(readFileSync(new URL('../supabase/migrations/202612160001_membership.sql',import.meta.url),'utf8'));
console.log('Migration applied successfully');
const a='10000000-0000-4000-8000-000000000001',b='10000000-0000-4000-8000-000000000002',c='10000000-0000-4000-8000-000000000003';
await db.exec(`insert into auth.users values('${a}'),('${b}'),('${c}'); insert into public.membership_admins values('${a}','0011'),('${b}','0022'); insert into public.membership_districts values('001101','Test Provinsi','Test Kabupaten A','Test Kecamatan A'),('002201','Test Provinsi','Test Kabupaten B','Test Kecamatan B');`);
async function as(role,user=''){await db.exec('reset role');await db.query(`select set_config('request.jwt.claim.sub',$1,false)`,[user]);await db.exec(`set role ${role}`)}
const create=(nik,code,name='TEST')=>`insert into public.membership_members(nik,full_name,district_code,domicile_status,skip_photo,consent_recorded) values('${nik}','${name}','${code}','same',true,true) returning id`;
async function denied(sql){await assert.rejects(()=>db.query(sql))}
await as('authenticated',a); assert.equal((await db.query('select membership_is_admin() as allowed')).rows[0].allowed,true);
assert.deepEqual((await db.query("select code from membership_region_options('regency','00')")).rows,[{code:'0011'}]);
assert.deepEqual((await db.query('select user_id,scope_prefix from membership_admins')).rows,[{user_id:a,scope_prefix:'0011'}]);
await denied("update membership_admins set scope_prefix=null");
const memberA=(await db.query(create('0000000000000001','001101'))).rows[0].id;
await denied(create('0000000000000002','002201'));await denied(create('0000000000000001','001101'));await denied(create('bad','001101'));await denied(`insert into membership_members(nik,full_name,district_code,domicile_status,consent_recorded) values('0000000000000003','TEST','001101','same',false)`);
await denied(`update membership_members set full_name='Changed' where id='${memberA}'`);
await denied(`delete from membership_members where id='${memberA}'`);
await db.query(`insert into storage.objects(bucket_id,name) values('membership-documents','${memberA}/self')`);
await denied(`insert into storage.objects(bucket_id,name) values('membership-documents','${memberA}/other')`);
assert.equal((await db.query('select photo_self from membership_list(0)')).rows[0].photo_self,true);
await as('authenticated',b);assert.equal((await db.query('select id from membership_members')).rows.length,0);assert.equal((await db.query('select * from storage.objects')).rows.length,0);await denied(`insert into storage.objects(bucket_id,name) values('membership-documents','${memberA}/ktp')`);
const memberB=(await db.query(create('0000000000000002','002201'))).rows[0].id;assert.equal((await db.query('select * from membership_list(0)')).rows.length,1);
await as('authenticated',c);assert.equal((await db.query('select membership_is_admin() as allowed')).rows[0].allowed,false);assert.equal((await db.query('select * from membership_members')).rows.length,0);await denied(create('0000000000000003','001101'));assert.equal((await db.query('select * from storage.objects')).rows.length,0);
await as('anon');await denied('select * from membership_members');assert.equal((await db.query('select * from storage.objects')).rows.length,0);await denied(`insert into storage.objects(bucket_id,name) values('membership-documents','${memberB}/ktp')`);
await db.exec('reset role');assert.equal((await db.query('select * from membership_audit')).rows.length,2);assert.equal((await db.query("select public from storage.buckets where id='membership-documents'")).rows[0].public,false);
console.log('All access, RLS, document guards, validation and audit assertions passed'); await db.close();
