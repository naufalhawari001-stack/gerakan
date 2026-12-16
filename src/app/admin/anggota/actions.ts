"use server";
import { membershipAdmin, membershipClient } from "@/lib/membership/server";
import { validateMember } from "@/lib/membership/validation";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export async function login(_: {error:string}, form: FormData) {
  const email=String(form.get("email")||"").trim(),password=String(form.get("password")||"");
  if (!email || !password) return {error:"Masukkan email dan kata sandi."};
  try {
    const db=await membershipClient();
    const {error}=await db.auth.signInWithPassword({email,password});
    if (error) return {error:"Login gagal. Periksa kredensial atau hubungi administrator."};
    const {data,error: roleError}=await db.rpc("membership_is_admin");
    if (roleError || data!==true) {await db.auth.signOut();return {error:"Akun tidak memiliki akses administrasi anggota."};}
    await db.rpc("membership_record_activity",{action_name:"LOGIN"});
  } catch {return {error:"Layanan login belum tersedia."};}
  redirect("/admin/pengajuan");
}
export async function logout() { const db=await membershipClient();await db.auth.signOut();redirect("/admin"); }
export async function saveMember(raw: unknown):Promise<{id?:string; error?:string}> {
  try {
    const {db,authorized}=await membershipAdmin();
    if (!authorized) return {error:"Sesi admin tidak sah. Silakan masuk kembali."};
    let row;try {row=validateMember(raw);} catch (e) {return {error:e instanceof Error?e.message:"Isian tidak valid."};}
    const {data,error}=await db.from("membership_members").insert(row).select("id").single();
    if (error) return {error:error.code==="23505"?"NIK tidak dapat digunakan; mungkin sudah terdaftar.":error.code==="42501"?"Anda tidak memiliki akses ke wilayah ini.":error.code==="23503"?"Kecamatan tidak ditemukan.":"Data belum tersimpan. Periksa isian dan coba lagi."};
    revalidatePath("/admin/anggota");return {id:data.id};
  } catch {return {error:"Layanan penyimpanan tidak tersedia."};}
}
export async function checkNik(nik:string) {
  if (!/^\d{16}$/.test(nik)) return {error:"NIK wajib 16 digit."};
  try {
    const {db,authorized}=await membershipAdmin();if (!authorized) return {error:"Tidak berwenang."};
    const [region, member]=await Promise.all([db.from("membership_districts").select("code,province_name,regency_name,district_name").eq("code",nik.slice(0,6)).maybeSingle(),db.from("membership_members").select("id").eq("nik",nik).maybeSingle()]);
    if (region.error||member.error) return {error:"Pengecekan tidak tersedia."};
    return {district:region.data,duplicate:!!member.data};
  } catch {return {error:"Pengecekan tidak tersedia."};}
}
