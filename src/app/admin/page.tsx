import type {Metadata} from "next";
import Link from "next/link";
import {redirect} from "next/navigation";
import {ArrowLeft, ShieldCheck, UsersRound, LogOut} from "lucide-react";
import {membershipAdmin} from "@/lib/membership/server";
import LoginForm from "./anggota/LoginForm";
import {logout} from "./anggota/actions";

export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Login Admin | Gerakan Rakyat Banyumas",robots:{index:false,follow:false}};
export default async function AdminLogin(){
 let session:Awaited<ReturnType<typeof membershipAdmin>>|null=null,unavailable=false;
 try{session=await membershipAdmin();}catch{unavailable=true;}
 if(session?.user&&session.authorized)redirect("/admin/pengajuan");
 return <main className="min-h-screen grid lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] bg-[#f5f6f8] text-slate-900">
  <section className="relative bg-[#17212f] text-white px-6 py-8 sm:px-10 lg:p-12 xl:p-16 flex flex-col justify-between overflow-hidden">
   <div className="absolute -top-32 -right-36 w-[360px] h-[360px] rounded-full border-[65px] border-white/[0.035] pointer-events-none"/>
   <div className="relative flex items-center gap-3"><div className="w-11 h-11 rounded-xl bg-[#e65c24] grid place-items-center"><UsersRound size={25}/></div><div><p className="font-bold text-base">Gerakan Rakyat</p><p className="text-slate-400 text-xs mt-0.5">Kabupaten Banyumas</p></div></div>
   <div className="relative py-10 lg:py-0"><div className="w-12 h-1 rounded-full bg-[#e65c24] mb-5"/><h1 className="text-3xl sm:text-4xl xl:text-5xl font-extrabold leading-tight tracking-tight">Portal administrasi<br/>keanggotaan</h1><p className="text-slate-300 text-sm sm:text-base max-w-md leading-relaxed mt-5">Kelola pengajuan calon anggota dan data anggota dalam satu dashboard.</p></div>
   <div className="relative hidden lg:flex items-center gap-3 text-slate-400 text-sm"><ShieldCheck size={20} className="text-emerald-300"/> Akses terbatas untuk petugas berwenang</div>
  </section>
  <section className="flex flex-col px-5 py-8 sm:px-10 lg:py-10"><div className="max-w-[445px] mx-auto w-full flex-1 flex flex-col justify-center"><div className="mb-7"><Link href="/" className="inline-flex gap-2 items-center text-sm font-medium text-slate-500 hover:text-orange-700"><ArrowLeft size={16}/> Kembali ke website</Link></div><div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-9 shadow-[0_8px_35px_rgba(15,23,42,0.05)]"><div className="w-12 h-12 rounded-xl grid place-items-center bg-orange-50 text-[#e65c24] mb-5"><ShieldCheck size={25}/></div><h2 className="font-extrabold tracking-tight text-2xl">Masuk admin</h2><p className="text-sm text-slate-500 leading-relaxed mt-2 mb-7">Masukkan email dan kata sandi akun admin Anda.</p>{unavailable?<p role="alert" className="rounded-lg border border-red-100 bg-red-50 text-red-800 text-sm p-3">Layanan login belum tersedia. Coba lagi nanti.</p>:session?.user?<form action={logout}><p className="p-3 rounded-lg bg-red-50 text-red-800 text-sm mb-4">Akun ini tidak memiliki hak akses admin.</p><button className="flex w-full items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg p-3 font-semibold"><LogOut size={18}/> Keluar dari akun</button></form>:<LoginForm/>}</div><p className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-500"><ShieldCheck size={15} className="text-emerald-600"/> Data keanggotaan bersifat privat</p></div><p className="text-center mt-7 text-xs text-slate-400">© 2026 Gerakan Rakyat Banyumas</p></section>
 </main>;
}
