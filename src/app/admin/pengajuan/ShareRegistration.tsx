"use client";
import {useState} from "react";
import { Copy,Check } from "lucide-react";
export default function ShareRegistration({className=""}:{className?:string}){
 const [copied,setCopied]=useState(false),[failed,setFailed]=useState(false);
 async function copy(){try{await navigator.clipboard.writeText(new URL("/pendaftaran",window.location.origin).href);setCopied(true);setFailed(false);setTimeout(()=>setCopied(false),2500);}catch{setFailed(true);}}
 return <div className={className}><button type="button" onClick={copy} className="flex w-full justify-center items-center whitespace-nowrap gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-orange-300 hover:text-orange-700 transition-colors">{copied?<Check size={16} className="text-emerald-600"/>:<Copy size={16}/>} {copied?"Tautan disalin":"Salin tautan"}</button>{failed&&<p className="text-xs text-red-700 mt-1" role="alert">Gagal menyalin. Buka formulir dan salin alamatnya.</p>}</div>
}
