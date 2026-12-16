import type {Metadata} from "next";
import Link from "next/link";
import {membershipAdmin} from "@/lib/membership/server";
import DocumentButton from "./DocumentButton";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Pengajuan Calon Anggota",robots:{index:false,follow:false}};
const fields=[["nik","NIK"],["full_name","Nama lengkap"],["whatsapp","WhatsApp"],["birth_place","Tempat lahir"],["birth_date","Tanggal lahir"],["gender","Jenis kelamin"],["ktp_district_code","Kode kecamatan KTP"],["address","Alamat"],["rt","RT"],["rw","RW"],["village","Desa / kelurahan"],["religion","Agama"],["marital_status","Status perkawinan"],["family_card","No. KK"]] as const;
export default async function Inbox({searchParams}:{searchParams:Promise<{page?:string}>}){
  const params=await searchParams;const raw=Number(params.page??"1"),page=Number.isSafeInteger(raw)&&raw>0&&raw<100000?raw:1;
  const {db,user,authorized}=await membershipAdmin();
  if(!user||!authorized)return <main className="p-8 max-w-xl mx-auto"><h1 className="font-bold text-2xl">Pengajuan anggota</h1><p className="mt-4">Akses hanya untuk admin berwenang.</p><Link className="underline text-orange-800" href="/admin/anggota">Masuk sebagai admin</Link></main>;
  const {data:scope,error:scopeError}=await db.from("membership_admins").select("scope_prefix").eq("user_id",user.id).single();
  if(scopeError||!scope)return <main className="p-8">Hak akses tidak dapat diperiksa.</main>;
  let query=db.from("membership_applications").select("*",{count:"exact"}).order("created_at",{ascending:false}).order("id").range((page-1)*25,page*25-1);
  if(scope.scope_prefix)query=query.like("district_code",scope.scope_prefix+"%");
  const [{data,error,count},{data:districts}]=await Promise.all([query,db.from("membership_districts").select("code,district_name")]);
  const url=process.env.NEXT_PUBLIC_MEMBERSHIP_SUPABASE_URL!,anonKey=process.env.NEXT_PUBLIC_MEMBERSHIP_SUPABASE_ANON_KEY!;
  return <main className="min-h-screen bg-gray-100 px-4 py-8 text-gray-900"><div className="max-w-5xl mx-auto"><Link href="/admin/anggota" className="text-sm font-bold text-orange-800">← Kembali ke administrasi anggota</Link><div className="mt-5 mb-6"><h1 className="font-extrabold text-3xl">Pengajuan calon anggota</h1><p className="text-gray-600 mt-1">Form yang dikirim sendiri oleh calon anggota. Belum menjadi anggota terverifikasi.</p></div>
  {error?<p role="alert" className="p-4 rounded-xl bg-red-50 text-red-800">Pengajuan gagal dimuat. Coba kembali nanti.</p>:<><p className="mb-4 text-sm font-semibold">{count??0} pengajuan di lingkup Anda</p>{!data?.length&&<p className="bg-white border p-6 rounded-xl">Belum ada pengajuan pada halaman ini.</p>}
  <div className="space-y-3">{(data??[]).map(row=><details key={row.id} className="bg-white rounded-xl border border-gray-200"><summary className="cursor-pointer p-5"><span className="font-bold">{row.full_name}</span><span className="block text-sm text-gray-600 mt-1">{districts?.find(d=>d.code===row.district_code)?.district_name??row.district_code} · {new Date(row.created_at).toLocaleDateString("id-ID",{timeZone:"Asia/Jakarta"})} · NIK akhir {String(row.nik).slice(-4)}</span></summary><div className="border-t p-5"><dl className="grid sm:grid-cols-2 gap-4">{fields.map(([k,label])=><div key={k}><dt className="text-xs text-gray-500">{label}</dt><dd className="text-sm break-words font-medium">{row[k]??"—"}</dd></div>)}<div><dt className="text-xs text-gray-500">Domisili</dt><dd>{row.domicile_status==="same"?"Sesuai KTP":"Berbeda"}</dd></div><div><dt className="text-xs text-gray-500">KTA lama</dt><dd>{row.old_card?"Ya":"Tidak"}</dd></div><div><dt className="text-xs text-gray-500">Persetujuan</dt><dd>{row.consent_recorded?"Diberikan":"Belum"}</dd></div></dl><div className="mt-5 border-t pt-4 flex flex-wrap gap-3"><DocumentButton url={url} anonKey={anonKey} id={row.id} kind="self"/><DocumentButton url={url} anonKey={anonKey} id={row.id} kind="ktp"/></div><p className="mt-3 text-xs text-gray-500">Foto hanya dapat diunduh jika calon anggota telah mengunggahnya. Simpan dokumen secara aman.</p></div></details>)}</div>
  <div className="mt-6 flex items-center gap-4 text-sm">{page>1&&<Link className="underline" href={"?page="+(page-1)}>Sebelumnya</Link>}<span>Halaman {page}</span>{(count??0)>page*25&&<Link className="underline" href={"?page="+(page+1)}>Selanjutnya</Link>}</div></>}
  </div></main>;
}
