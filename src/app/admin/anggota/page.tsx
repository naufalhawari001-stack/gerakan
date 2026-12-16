import type { Metadata } from "next";
import AdminShell from "../AdminShell";
import { membershipAdmin } from "@/lib/membership/server";
import {redirect} from "next/navigation";
import MemberDashboard from "./MemberDashboard";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Administrasi Anggota",robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<{tab?:string}>}){
  const selected=(await searchParams).tab==="list"?"list":"form";
  if(!process.env.NEXT_PUBLIC_MEMBERSHIP_SUPABASE_URL||!process.env.NEXT_PUBLIC_MEMBERSHIP_SUPABASE_ANON_KEY) return <main className="max-w-xl mx-auto p-8 mt-12"><h1 className="text-2xl font-bold">Administrasi anggota</h1><p className="mt-4">Integrasi database belum dikonfigurasi. Hubungi pengelola sistem.</p></main>;
  let session;try {session=await membershipAdmin();}catch{return <main className="max-w-xl mx-auto p-8 mt-12"><h1 className="font-bold text-2xl">Administrasi anggota</h1><p>Layanan database tidak tersedia.</p></main>}
  if(!session.user||!session.authorized) redirect("/admin");
  const {data:scope,error:scopeError}=await session.db.from("membership_admins").select("scope_prefix").eq("user_id",session.user.id).single();
  if(scopeError||!scope)return <main className="p-8">Hak akses tidak dapat diperiksa.</main>;
  return <AdminShell active={selected==="list"?"members":"manual"} email={session.user.email??""} scope={scope.scope_prefix}><MemberDashboard key={selected} tab={selected} url={process.env.NEXT_PUBLIC_MEMBERSHIP_SUPABASE_URL} anonKey={process.env.NEXT_PUBLIC_MEMBERSHIP_SUPABASE_ANON_KEY}/></AdminShell>;
}
