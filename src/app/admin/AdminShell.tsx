import Link from "next/link";
import { Inbox, UsersRound, UserRoundPlus, ExternalLink, ShieldCheck, LogOut, ChevronRight, BarChart3, History } from "lucide-react";
import { logout } from "./anggota/actions";
type Active = "inbox"|"members"|"manual"|"statistics"|"activity";
const navigation = [
 {id:"inbox",label:"Pengajuan masuk",href:"/admin/pengajuan",icon:Inbox},
 {id:"members",label:"Daftar anggota",href:"/admin/anggota?tab=list",icon:UsersRound},
 {id:"manual",label:"Tambah anggota",href:"/admin/anggota",icon:UserRoundPlus},
 {id:"statistics",label:"Statistik pendataan",href:"/admin/statistik",icon:BarChart3},
 {id:"activity",label:"Aktivitas admin",href:"/admin/aktivitas",icon:History},
] as const;
export default function AdminShell({active,email,scope,children}:{active:Active;email:string;scope:string|null;children:React.ReactNode}){
 const scopeLabel=scope==="3302"?"Kabupaten Banyumas":scope?("Wilayah "+scope):"Seluruh wilayah";
 const current=navigation.find(item=>item.id===active)?.label??"Administrasi";
 return <div className="min-h-screen bg-[#f5f6f8] text-slate-900 flex flex-col lg:flex-row">
  <aside className="flex flex-col bg-[#17212f] text-white lg:sticky lg:top-0 lg:h-screen lg:w-[258px] lg:shrink-0">
   <div className="flex items-center gap-3 px-5 pt-5 pb-4 lg:px-6 lg:pt-7 lg:pb-7">
     <div className="grid place-items-center w-11 h-11 shrink-0 rounded-xl bg-[#e65c24] text-white shadow-sm"><UsersRound size={24} strokeWidth={2}/></div>
     <div className="min-w-0"><p className="text-[14px] font-bold tracking-tight">Gerakan Rakyat</p><p className="text-[11px] text-slate-400 mt-0.5">Portal Keanggotaan</p></div>
   </div>
   <nav aria-label="Navigasi admin" className="px-3 pb-4 lg:px-4 lg:pb-6">
     <p className="hidden lg:block text-[10px] font-semibold tracking-widest uppercase text-slate-400 px-3 mb-3">Keanggotaan</p>
     <div className="flex overflow-x-auto gap-1 lg:flex-col lg:gap-1.5">{navigation.map(({id,label,href,icon:Icon})=><Link aria-current={active===id?"page":undefined} key={id} href={href} className={"relative rounded-lg flex items-center gap-3 px-3.5 py-3 text-[13px] whitespace-nowrap font-medium transition-colors "+(active===id?"bg-[#e65c24] text-white shadow-sm":"text-slate-300 hover:bg-white/10 hover:text-white")}><Icon size={19} strokeWidth={1.8}/><span>{label}</span></Link>)}</div>
     <div className="mt-5 pt-4 border-t border-white/10 hidden lg:block"><Link href="/pendaftaran" target="_blank" rel="noopener noreferrer" className="rounded-lg flex items-center gap-3 px-3.5 py-3 text-[13px] text-slate-300 hover:bg-white/10 hover:text-white"><ExternalLink size={18}/><span>Form pendaftaran</span></Link></div>
   </nav>
   <div className="hidden lg:block mt-auto px-4 pb-5"><div className="bg-white/5 border border-white/10 rounded-xl p-3.5"><div className="flex items-center gap-2 text-emerald-300"><ShieldCheck size={16}/><span className="text-xs font-semibold">Akses admin</span></div><p className="text-xs text-slate-300 mt-2">{scopeLabel}</p></div><div className="mt-4 flex items-center gap-2 min-w-0 px-1"><div className="bg-[#334155] rounded-full w-9 h-9 shrink-0 grid place-items-center text-sm font-bold">{(email[0]??"A").toUpperCase()}</div><div className="min-w-0 flex-1"><p className="text-xs font-semibold">Administrator</p><p className="text-[10px] truncate text-slate-400" title={email}>{email}</p></div><form action={logout}><button title="Keluar" aria-label="Keluar" className="p-2 text-slate-400 hover:text-white rounded-md hover:bg-white/10"><LogOut size={18}/></button></form></div></div>
  </aside>
  <div className="min-w-0 flex-1"><header className="bg-white border-b border-slate-200 px-4 sm:px-7 xl:px-9 h-[68px] flex items-center justify-between gap-4"><div className="flex items-center gap-2 text-xs sm:text-sm text-slate-500 min-w-0"><span className="hidden sm:inline">Administrasi</span><ChevronRight size={15} className="hidden sm:block shrink-0 text-slate-400"/><span className="font-semibold text-slate-800 truncate">{current}</span></div><div className="flex items-center gap-3"><span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600 hidden sm:inline-flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-emerald-500"/>{scopeLabel}</span><form action={logout} className="lg:hidden"><button className="text-sm font-medium flex items-center gap-2 text-slate-600" aria-label="Keluar"><LogOut size={18}/><span className="hidden sm:inline">Keluar</span></button></form></div></header>
   <main className="max-w-[1600px] mx-auto px-4 py-6 sm:px-7 sm:py-8 xl:px-9 xl:py-9">{children}</main>
  </div>
 </div>;
}
