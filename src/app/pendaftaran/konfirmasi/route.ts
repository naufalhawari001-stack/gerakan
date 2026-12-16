import { NextResponse, type NextRequest } from "next/server";
import { membershipClient } from "@/lib/membership/server";
export async function GET(request:NextRequest){
  const code=request.nextUrl.searchParams.get("code");
  const target=new URL("/pendaftaran",request.url);
  try{if(code){const db=await membershipClient();const {error}=await db.auth.exchangeCodeForSession(code);if(!error)return NextResponse.redirect(target);}}catch{/* generic error */}
  target.searchParams.set("verifikasi","gagal");
  return NextResponse.redirect(target);
}
