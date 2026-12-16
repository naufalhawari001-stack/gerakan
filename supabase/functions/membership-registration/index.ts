import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import {createClient} from "npm:@supabase/supabase-js@2.105.3";
import {validateMember} from "./validation.ts";
const allowed=new Set(["https://www.gerakanrakyatbms.com","https://gerakanrakyatbms.com","https://gerakan.vercel.app","https://gerakan-git-feat-pendaftaran-mandiri-naufals-projects-24c26768.vercel.app"]);
const limit=11*1024*1024;
const bucket="membership-applications";
const idPattern=/^[0-9]{16}$/;
async function validImage(file:File){
 if(file.size<12||file.size>5*1024*1024)return false;
 const b=new Uint8Array(await file.slice(0,12).arrayBuffer());
 return file.type==="image/jpeg"&&b[0]===255&&b[1]===216&&b[2]===255 ||
 file.type==="image/png"&&[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v) ||
 file.type==="image/webp"&&String.fromCharCode(...b.slice(0,4))==="RIFF"&&String.fromCharCode(...b.slice(8,12))==="WEBP";
}
async function readForm(req:Request){
 const ct=req.headers.get("content-type")??"";if(!ct.startsWith("multipart/form-data;"))throw new Error("format");
 if(Number(req.headers.get("content-length")??0)>limit)throw new Error("size");
 const reader=req.body?.getReader();if(!reader)throw new Error("body");
 const chunks:Uint8Array[]=[];let total=0;
 while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit){await reader.cancel();throw new Error("size");}chunks.push(value);}
 const buffer=new Uint8Array(total);let offset=0;for(const chunk of chunks){buffer.set(chunk,offset);offset+=chunk.length;}
 return await new Response(buffer,{headers:{"content-type":ct}}).formData();
}
Deno.serve(async(req)=>{
 const origin=req.headers.get("origin");
 const cors={"Access-Control-Allow-Origin":origin&&allowed.has(origin)?origin:"https://www.gerakanrakyatbms.com","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"content-type, apikey","Vary":"Origin","Cache-Control":"no-store"};
 const reply=(status:number,data:Record<string,unknown>)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json"}});
 if(origin&&!allowed.has(origin))return reply(403,{error:"Asal permintaan tidak diizinkan."});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return reply(405,{error:"Metode tidak diizinkan."});
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!key)return reply(503,{error:"Pendaftaran belum tersedia."});
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 let id:string|undefined,uploaded:string[]=[];
 try{
  // The global database limit is authoritative. Header-based per-client limits are best-effort.
  const ip=(req.headers.get("x-real-ip")||req.headers.get("x-forwarded-for")?.split(",").at(-1)||"").trim().slice(0,128);
  let hash:string|null=null;
  if(ip){const hmac=await crypto.subtle.importKey("raw",new TextEncoder().encode(key),{name:"HMAC",hash:"SHA-256"},false,["sign"]);const sig=await crypto.subtle.sign("HMAC",hmac,new TextEncoder().encode(ip));hash=Array.from(new Uint8Array(sig),b=>b.toString(16).padStart(2,"0")).join("");}
  const rate=await db.rpc("membership_registration_rate",{client_hash:hash});
  if(rate.error)return reply(503,{error:"Pendaftaran belum tersedia."});
  if(!rate.data)return reply(429,{error:"Batas pengajuan sementara tercapai. Coba lagi nanti."});
  let body:FormData;try{body=await readForm(req);}catch{return reply(400,{error:"Format atau ukuran pengajuan tidak sesuai."});}
  if(body.get("website"))return reply(400,{error:"Pengajuan tidak valid."});
  const raw=body.get("data");if(typeof raw!=="string"||raw.length>10000)return reply(400,{error:"Isian tidak valid."});
  let parsed;try{parsed=validateMember(JSON.parse(raw));}catch(e){return reply(400,{error:e instanceof Error?e.message:"Isian tidak valid."});}
  if(!idPattern.test(parsed.nik)||!parsed.district_code.startsWith("3302"))return reply(400,{error:"Pilih wilayah Banyumas yang valid."});
  const district=await db.from("membership_districts").select("code").eq("code",parsed.district_code).maybeSingle();
  if(district.error||!district.data)return reply(400,{error:"Kecamatan tidak tersedia."});
  const photos=[["self",body.get("self")],["ktp",body.get("ktp")]] as const;
  if(!parsed.skip_photo){for(const [,file] of photos){if(!(file instanceof File)||!await validImage(file))return reply(400,{error:"Foto harus JPG, PNG atau WebP maksimal 5 MB."});}}
  id=crypto.randomUUID();
  if(!parsed.skip_photo){for(const [kind,file] of photos){const path=id+"/"+kind;const result=await db.storage.from(bucket).upload(path,file as File,{contentType:(file as File).type,upsert:false});if(result.error)throw new Error("upload");uploaded.push(path);}}
  const result=await db.from("membership_applications").insert({...parsed,id,created_by:null});
  if(result.error)throw new Error("save");
  return reply(201,{id});
 }catch{
  if(uploaded.length)await db.storage.from(bucket).remove(uploaded).catch(()=>{});
  return reply(503,{error:"Pengajuan belum tersimpan. Coba lagi nanti."});
 }
});
