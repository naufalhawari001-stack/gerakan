import type { Metadata } from "next";
import Link from "next/link";
import { membershipAdmin } from "@/lib/membership/server";
import LoginForm from "./LoginForm";
import MemberDashboard from "./MemberDashboard";
import { logout } from "./actions";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Administrasi Anggota",robots:{index:false,follow:false}};
export default async function Page(){
  if(!process.env.NEXT_PUBLIC_MEMBERSHIP_SUPABASE_URL||!process.env.NEXT_PUBLIC_MEMBERSHIP_SUPABASE_ANON_KEY) return <main className="max-w-xl mx-auto p-8 mt-12"><h1 className="text-2xl font-bold">Administrasi anggota</h1><p className="mt-4">Integrasi database belum dikonfigurasi. Hubungi pengelola sistem.</p></main>;
  let session;try {session=await membershipAdmin();}catch{return <main className="max-w-xl mx-auto p-8 mt-12"><h1 className="font-bold text-2xl">Administrasi anggota</h1><p>Layanan database tidak tersedia.</p></main>}
  if(!session.user||!session.authorized) return <main className="min-h-screen grid place-items-center bg-gray-100 p-4"><div className="bg-white border border-gray-200 shadow-sm rounded-2xl p-8 w-full max-w-md"><p className="text-orange-700 font-semibold text-sm">GERAKAN RAKYAT BANYUMAS</p><h1 className="text-2xl font-bold mt-2">Masuk admin anggota</h1><p className="text-gray-600 text-sm mt-2 mb-6">Akses hanya untuk petugas yang telah diberi izin.</p>{session.user?<form action={logout}><p className="mb-4 text-red-700 text-sm">Akun tidak memiliki hak akses. Hubungi pengelola.</p><button className="bg-gray-900 text-white rounded-lg p-3">Keluar</button></form>:<LoginForm/>}</div></main>;
  return <><div className="bg-orange-50 border-b border-orange-200 px-4 py-3 text-center"><Link href="/admin/pengajuan" className="font-bold text-orange-800 underline">Lihat pengajuan calon anggota →</Link></div><MemberDashboard url={process.env.NEXT_PUBLIC_MEMBERSHIP_SUPABASE_URL} anonKey={process.env.NEXT_PUBLIC_MEMBERSHIP_SUPABASE_ANON_KEY}/></>;
}
