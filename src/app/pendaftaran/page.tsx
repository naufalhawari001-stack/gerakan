import type { Metadata } from "next";
import { getHomePageData } from "@/lib/sanity.fetch";
import DynamicHeader from "@/components/DynamicHeader";
import Footer from "@/components/Footer";
import { membershipClient } from "@/lib/membership/server";
import RegistrationForm from "./RegistrationForm";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {title:"Pendaftaran Anggota | Gerakan Rakyat BMS",description:"Form pengajuan keanggotaan Gerakan Rakyat Banyumas."};
export default async function PendaftaranPage() {
  const {settings}=await getHomePageData();
  const url=process.env.NEXT_PUBLIC_MEMBERSHIP_SUPABASE_URL,key=process.env.NEXT_PUBLIC_MEMBERSHIP_SUPABASE_ANON_KEY;
  let email="",userId="";
  if(url&&key){try{const db=await membershipClient();const {data:{user}}=await db.auth.getUser();if(user?.email&&user.email_confirmed_at){email=user.email;userId=user.id;}}catch{/* shown by form */}}
  return <main className="min-h-screen bg-gray-100 text-gray-900"><DynamicHeader/><section className="bg-[#1a1a1a] text-white pt-36 pb-16 px-5"><div className="max-w-5xl mx-auto"><p className="text-orange-400 font-semibold text-sm">GERAKAN RAKYAT BANYUMAS</p><h1 className="mt-3 text-4xl md:text-5xl font-extrabold tracking-tight">Pendaftaran anggota</h1><p className="mt-4 text-gray-300">Isi data Anda sendiri. Pengajuan akan diterima oleh admin wilayah untuk ditinjau.</p></div></section><div className="max-w-5xl mx-auto px-4 py-8">{url&&key?<RegistrationForm key={userId||'guest'} url={url} anonKey={key} initialEmail={email} userId={userId}/>:<p className="bg-white border p-6 rounded-xl">Pendaftaran belum tersedia.</p>}</div><Footer settings={settings}/></main>;
}
