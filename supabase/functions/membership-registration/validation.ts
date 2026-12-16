export type MemberForm = {
  nik: string; full_name: string; whatsapp: string; birth_place: string; birth_date: string; gender: string;
  district_code: string; domicile_status: "same" | "different"; address: string; rt: string; rw: string; village: string;
  religion: string; marital_status: string; family_card: string; skip_photo: boolean; old_card: boolean; consent_recorded: boolean;
};
export const blankMember: MemberForm = {nik:"",full_name:"",whatsapp:"",birth_place:"",birth_date:"",gender:"",district_code:"",domicile_status:"same",address:"",rt:"",rw:"",village:"",religion:"",marital_status:"",family_card:"",skip_photo:false,old_card:false,consent_recorded:false};
export type District = {code:string; province_name:string; regency_name:string; district_name:string};
const text = (value: unknown, max: number) => {
  if (typeof value !== "string" || value.trim().length > max) throw new Error("Isian tidak valid atau terlalu panjang.");
  return value.trim();
};
export function validateMember(raw: unknown) {
  if (!raw || typeof raw !== "object") throw new Error("Isian tidak valid.");
  const x = raw as Partial<MemberForm>;
  const nik=text(x.nik,16), full_name=text(x.full_name,200), district_code=text(x.district_code,6);
  if (!/^\d{16}$/.test(nik)) throw new Error("NIK wajib 16 digit.");
  if (!full_name) throw new Error("Nama lengkap wajib diisi.");
  if (!/^\d{6}$/.test(district_code)) throw new Error("Pilih kecamatan DPC dari referensi wilayah.");
  if (x.domicile_status !== "same" && x.domicile_status !== "different") throw new Error("Pilih status domisili.");
  if (x.consent_recorded !== true) throw new Error("Konfirmasi persetujuan pengolahan data anggota.");
  if (typeof x.skip_photo !== "boolean" || typeof x.old_card !== "boolean") throw new Error("Opsi tidak valid.");
  const whatsapp=text(x.whatsapp,16).replace(/[\s-]/g, "");
  if (whatsapp && !/^\+?\d{8,15}$/.test(whatsapp)) throw new Error("Nomor WhatsApp tidak valid.");
  const date=text(x.birth_date,10);
  if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0,10)!==date || date>new Date().toISOString().slice(0,10))) throw new Error("Tanggal lahir tidak valid.");
  const gender=text(x.gender,20);
  if (gender && !["Laki-laki","Perempuan"].includes(gender)) throw new Error("Jenis kelamin tidak valid.");
  const different=x.domicile_status === "different";
  const optional=(v:unknown,max:number)=>different?text(v,max)||null:null;
  const rt=optional(x.rt,3),rw=optional(x.rw,3),kk=optional(x.family_card,16),religion=optional(x.religion,40),marital=optional(x.marital_status,30);
  if ((rt&&!/^\d{1,3}$/.test(rt))||(rw&&!/^\d{1,3}$/.test(rw))) throw new Error("RT/RW harus berupa angka maksimal 3 digit.");
  if (kk&&!/^\d{16}$/.test(kk)) throw new Error("Nomor KK wajib 16 digit jika diisi.");
  if (religion && !["Islam","Kristen","Katolik","Hindu","Buddha","Konghucu","Kepercayaan lainnya"].includes(religion)) throw new Error("Agama tidak valid.");
  if (marital && !["Belum menikah","Menikah","Cerai hidup","Cerai mati"].includes(marital)) throw new Error("Status perkawinan tidak valid.");
  return {nik,full_name,whatsapp:whatsapp||null,birth_place:text(x.birth_place,100)||null,birth_date:date||null,gender:gender||null,district_code,domicile_status:x.domicile_status,address:optional(x.address,500),rt,rw,village:optional(x.village,100),religion,marital_status:marital,family_card:kk,skip_photo:x.skip_photo,old_card:x.old_card,consent_recorded:true};
}
