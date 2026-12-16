import test from 'node:test';
import assert from 'node:assert/strict';
import {blankMember, validateMember} from '../src/lib/membership/validation.ts';
const form=()=>({...blankMember, nik:'0000000000000000',full_name:'Anggota Uji',district_code:'000000',skip_photo:true,consent_recorded:true});
test('validates required identity and keeps identifiers as strings',()=>{const row=validateMember(form());assert.equal(row.nik,'0000000000000000');assert.equal(row.district_code,'000000');});
test('rejects malformed identity and absent consent',()=>{assert.throws(()=>validateMember({...form(),nik:'12345'}),/NIK/);assert.throws(()=>validateMember({...form(),consent_recorded:false}),/persetujuan/);assert.throws(()=>validateMember({...form(),full_name:'   '}),/Nama/);});
test('same address drops additional administration details',()=>{const r=validateMember({...form(),address:'Synthetic',family_card:'0000000000000000',religion:'Islam'});assert.equal(r.address,null);assert.equal(r.family_card,null);assert.equal(r.religion,null);});
test('different address validates KK and RT/RW',()=>{assert.throws(()=>validateMember({...form(),domicile_status:'different',family_card:'000'}),/KK/);assert.throws(()=>validateMember({...form(),domicile_status:'different',rt:'abc'}),/RT/);assert.equal(validateMember({...form(),domicile_status:'different',rt:'001'}).rt,'001');});
test('rejects impossible birth date, unknown gender and malformed district',()=>{assert.throws(()=>validateMember({...form(),birth_date:'2000-02-30'}),/Tanggal/);assert.throws(()=>validateMember({...form(),gender:'x'}),/kelamin/);assert.throws(()=>validateMember({...form(),district_code:'bukan'}),/kecamatan/);});
