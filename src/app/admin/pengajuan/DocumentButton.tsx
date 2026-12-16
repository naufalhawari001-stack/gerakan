"use client";
import {useState} from "react";
import { Download } from "lucide-react";
import {createBrowserClient} from "@supabase/ssr";
export default function DocumentButton({url,anonKey,id,kind}:{url:string;anonKey:string;id:string;kind:"self"|"ktp"}){
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 const download=async()=>{setBusy(true);setError("");try{const db=createBrowserClient(url,anonKey);const {data,error}=await db.storage.from("membership-applications").download(id+"/"+kind);if(error||!data){setError("Dokumen belum tersedia.");return;}const ext=data.type==="image/png"?"png":data.type==="image/webp"?"webp":"jpg";const href=URL.createObjectURL(data);const a=document.createElement("a");a.href=href;a.download=id+"-"+kind+"."+ext;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),1000);}catch{setError("Unduh gagal.");}finally{setBusy(false);}};
 return <div><button type="button" disabled={busy} className="inline-flex items-center gap-2 border border-slate-200 hover:border-orange-300 hover:text-orange-700 rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50" onClick={download}><Download size={16}/>{busy?"Mengunduh…":kind==="self"?"Unduh foto diri":"Unduh foto KTP"}</button>{error&&<p className="text-xs text-red-700 mt-1" role="alert">{error}</p>}</div>;
}
