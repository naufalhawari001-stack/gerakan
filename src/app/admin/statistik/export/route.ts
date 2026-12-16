import {membershipAdmin} from "@/lib/membership/server";
import {statisticsWorkbook} from "@/lib/membership/statisticsWorkbook";
export const dynamic="force-dynamic";
export const runtime="nodejs";
export async function GET(){
 const {db,user,authorized}=await membershipAdmin();if(!user||!authorized)return new Response("Tidak berwenang.",{status:403});
 const {data,error}=await db.rpc("membership_intake_summary");
 if(error)return new Response("Statistik tidak dapat dimuat.",{status:503});
 const audit=await db.rpc("membership_record_activity",{action_name:"EXPORT_STATISTICS"});
 if(audit.error)return new Response("Ekspor tidak dapat dicatat.",{status:503});
 const rows=(data??[]).map((r:{district_name:string;received:number})=>({district_name:r.district_name,received:Number(r.received)}));
 const file=statisticsWorkbook(rows);
 return new Response(new Uint8Array(file),{headers:{"Content-Type":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","Content-Disposition":"attachment; filename=statistik-pendataan.xlsx","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
}
