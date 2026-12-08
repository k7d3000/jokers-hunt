import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { createHash, createHmac, createCipheriv, createDecipheriv, randomBytes, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { isHuntOpen, HUNT_OPEN_LABEL } from '@/lib/launch';

function env(name:string) {
 const v=process.env[name];
 if(!v) throw new Error(`Missing server environment variable: ${name}`);
 return v;
}
export const db = createClient(env('SUPABASE_URL'),env('SUPABASE_SERVICE_ROLE_KEY'),{
 auth:{persistSession:false,autoRefreshToken:false}
});
export const anon = () => createClient(env('SUPABASE_URL'),env('SUPABASE_ANON_KEY'),{
 auth:{persistSession:false,autoRefreshToken:false}
});
export class ApiError extends Error { constructor(public status:number, message:string){ super(message); } }
export function assertDb(error: {message:string}|null) {
 if(error) { console.error('Database:',error.message); throw new ApiError(500,'Database error. Please try again.'); }
}
export function json(data:unknown,status=200){return NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});}
export function action(handler:(r:NextRequest)=>Promise<NextResponse>) {
 return async (r:NextRequest):Promise<NextResponse> => {
  try {
   if(!['GET','HEAD'].includes(r.method)) {
    const origin=r.headers.get('origin');
    if(r.headers.get('sec-fetch-site')==='cross-site') throw new ApiError(403,'Invalid request origin.');
    // The configured public origin can differ from the URL behind a reverse proxy.
    if(origin && origin!==new URL(r.url).origin && origin!==new URL(siteUrl(r)).origin) {
     throw new ApiError(403,'Invalid request origin.');
    }
   }
   return await handler(r);
  } catch(err) {
   if(err instanceof ApiError) return json({error:err.message},err.status);
   if(err && typeof err==='object' && 'issues' in err) return json({error:'Please check the fields and try again.'},400);
   console.error('API error:',err);
   return json({error:'Something went wrong. Please try again.'},500);
  }
 };
}
// Bound JSON before parsing, including requests without a Content-Length header.
export async function readJson(r:NextRequest):Promise<unknown>{
 const max=64*1024;
 if(Number(r.headers.get('content-length'))>max) throw new ApiError(413,'Request is too large.');
 const reader=r.body?.getReader();
 if(!reader) throw new ApiError(400,'A JSON body is required.');
 const chunks:Uint8Array[]=[];let bytes=0;
 try{
  while(true){
   const {done,value}=await reader.read();if(done)break;
   bytes+=value.byteLength;
   if(bytes>max){await reader.cancel();throw new ApiError(413,'Request is too large.');}
   chunks.push(value);
  }
 }finally{reader.releaseLock();}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}
 catch{throw new ApiError(400,'Invalid JSON request.');}
}
export const sha=(s:string)=>createHash('sha256').update(s).digest('hex');
export const keyed=(s:string)=>createHmac('sha256',env('GAME_SECRET')).update(s).digest('hex');
export const normalizeAnswer=(s:string)=>s.trim().replace(/\s+/g,' ').toLocaleUpperCase('en-US');
export const normalizeName=(s:string)=>s.trim().replace(/\s+/g,' ').toLocaleLowerCase('en-US');
export const hashAnswer=(s:string)=>keyed('answer:'+normalizeAnswer(s));
export const hashCheckpoint=(s:string)=>keyed('checkpoint:'+s.trim().toUpperCase());
export const hashAccess=(s:string)=>keyed('teamaccess:'+s.toUpperCase().replace(/[^A-Z0-9]/g,''));
export function sameHash(a:string,b:string) {
 const aa=Buffer.from(a,'hex'),bb=Buffer.from(b,'hex');
 return aa.length===bb.length && timingSafeEqual(aa,bb);
}
export function seal(s:string){
 const key=Buffer.from(env('GAME_ENCRYPTION_KEY'),'hex');
 if(key.length!==32) throw new Error('GAME_ENCRYPTION_KEY must be 64 hex characters.');
 const iv=randomBytes(12), c=createCipheriv('aes-256-gcm',key,iv);
 const ciphertext=Buffer.concat([c.update(s,'utf8'),c.final()]);
 return Buffer.concat([iv,c.getAuthTag(),ciphertext]).toString('base64');
}
export function unseal(s:string){
 const b=Buffer.from(s,'base64'),key=Buffer.from(env('GAME_ENCRYPTION_KEY'),'hex');
 const decipher=createDecipheriv('aes-256-gcm',key,b.subarray(0,12));
 decipher.setAuthTag(b.subarray(12,28));
 return Buffer.concat([decipher.update(b.subarray(28)),decipher.final()]).toString('utf8');
}
const alpha='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const backupLetters='ABCDEFGHJKLMNPQRSTUVWXYZ';
const backupDigits='23456789';
const backupSymbols='@#$%&*!?';
const backupAll=backupLetters+backupDigits+backupSymbols;
export function code(length:number) {
 const bytes=randomBytes(length); return [...bytes].map(n=>alpha[n%alpha.length]).join('');
}
export function newBackupCode() {
 const b=randomBytes(8);
 const chars=[
  backupLetters[b[0]%backupLetters.length],
  backupDigits[b[1]%backupDigits.length],
  backupSymbols[b[2]%backupSymbols.length],
  backupAll[b[3]%backupAll.length]
 ];
 for(let i=chars.length-1;i>0;i--){
  const j=b[4+i]%(i+1);
  [chars[i],chars[j]]=[chars[j],chars[i]];
 }
 return chars.join('');
}
export function newAccess(){const s=code(8);return `${s.slice(0,4)}-${s.slice(4)}`;}
export function newCheckpoint(){return randomBytes(24).toString('base64url');}
export const makeCookie=(name:string,value:string,days=30)=>{
 const res=NextResponse.json({ok:true}); res.cookies.set(name,value,{
  httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',
  path:'/',maxAge:days*86400
 }); return res;
};
export async function teamAuth() {
 const token=(await cookies()).get('joker_team')?.value;
 if(!token) throw new ApiError(401,'Please register or rejoin your team.');
 const {data:s,error}=await db.from('team_sessions').select('team_id').eq('token_hash',sha(token))
 .gt('expires_at',new Date().toISOString()).maybeSingle();
 assertDb(error);
 if(!s) throw new ApiError(401,'Your team session expired. Rejoin with your access code.');
 const {data:t,error:e}=await db.from('teams').select('id,name,leader_name,member_names,started_at,started_pause_seconds,finished_at').eq('id',s.team_id).single();
 assertDb(e);
 if(!t) throw new ApiError(401,'Team not found.');
 return t as {id:string;name:string;leader_name:string;member_names:string[]|null;started_at:string|null;started_pause_seconds:number|null;finished_at:string|null};
}
export async function adminAuth() {
 const token=(await cookies()).get('joker_admin')?.value;
 if(!token) throw new ApiError(401,'Organizer login required.');
 const {data:s,error}=await db.from('admin_sessions').select('user_id')
 .eq('token_hash',sha(token)).gt('expires_at',new Date().toISOString()).maybeSingle();
 assertDb(error);
 if(!s) throw new ApiError(401,'Organizer session expired. Please log in.');
 const {data:allowed,error:allowError}=await db.from('admin_users').select('id').eq('id',s.user_id).maybeSingle();
 assertDb(allowError);
 if(!allowed) throw new ApiError(401,'Organizer session expired. Please log in.');
 return s.user_id as string;
}
export async function isAdminSession() {
 try { await adminAuth(); return true; } catch { return false; }
}
export async function isAdminUniversalCode(input:string) {
 const universal=(process.env.ADMIN_UNIVERSAL_CODE??'JOKER-ADMIN').trim();
 if(!universal) return false;
 if(!sameHash(sha(normalizeAnswer(input)),sha(normalizeAnswer(universal)))) return false;
 return isAdminSession();
}
export async function activeGame() {
 if(!isHuntOpen()) throw new ApiError(423,`Registration is open now! The hunt automatically unlocks at ${HUNT_OPEN_LABEL}.`);
 const {data,error}=await db.from('game_settings').select('paused').eq('id',1).single();
 assertDb(error); if(data?.paused) throw new ApiError(423,'The Joker has paused the hunt. Check back shortly.');
}
const TEST_STAGES = [
 {
  id:'10000000-0000-4000-8000-000000000001',position:1,title:'The Whispering Card',suit:'♠',
  location:'Main Library Entrance',
  clue:'Where stories sleep in silent rows, the Joker hid your opening spade.',
  hint:'Listen closely for a voice that only repeats.',
  question:'I speak without a mouth and hear without ears. I have no body, but I come alive with sound. What am I?',
  answer:'ECHO',backup:'K7#Q'
 },
 {
  id:'10000000-0000-4000-8000-000000000002',position:2,title:'Three Is a Crowd',suit:'♥',
  location:'Central Courtyard',
  clue:'Meet where the campus paths cross in the open air to claim the heart.',
  hint:'Count each unique pair once.',
  question:'Three students all shake hands with one another exactly once. How many handshakes happen?',
  answer:'3',backup:'9@M4'
 },
 {
  id:'10000000-0000-4000-8000-000000000003',position:3,title:'The Secret Alphabet',suit:'♦',
  location:'Student Lounge',
  clue:'A coded diamond waits where players take a break between classes.',
  hint:'Use your Elderglyph decoder sheet to read each boxed word sigil and plain number rune.',
  question:'[ELDERGLYPH:STAFF PARKING NUMBER 184]',
  answer:'JOKER',backup:'R!2X'
 },
 {
  id:'10000000-0000-4000-8000-000000000004',position:4,title:'A Matter of Suits',suit:'♣',
  location:'Main Hall',
  clue:'Step into the busiest hall on campus — the Joker left a club in plain sight.',
  hint:'Think of the two red suits in a standard deck.',
  question:'In a standard deck, which red suit has a point at both the top and bottom of its symbol?',
  answer:'DIAMONDS',backup:'5&T8'
 },
 {
  id:'10000000-0000-4000-8000-000000000005',position:5,title:'The Final Key',suit:'★',
  location:'Security Office (Under Plant)',
  clue:'[ELDERGLYPH:SECURITY OFFICE UNDER PLANT]',
  hint:'Decode the Elderglyph runes to find where the final QR is hidden.',
  question:'I have keys but no locks, space but no rooms, and Enter but no doorway. What am I?',
  answer:'KEYBOARD',backup:'P?6N'
 }
] as const;

const ELDERGLYPH_STAGE4='[ELDERGLYPH:STAFF PARKING NUMBER 184]';
const ELDERGLYPH_STAGE5='[ELDERGLYPH:SECURITY OFFICE UNDER PLANT]';

export async function ensureTestStages() {
 const {data:existing,error}=await db.from('stages').select('id,position,title,clue,question,backup_ciphertext');
 assertDb(error);
 if(existing && existing.length>0) {
  for(const row of existing) {
   const patch:Record<string,unknown>={};
   let current='';
   try{ current=unseal(row.backup_ciphertext); }catch{}
   if(current.length!==4 || /^(TEST|DEMO)/i.test(current)) {
    const fresh=newBackupCode();
    patch.backup_hash=hashCheckpoint(fresh);
    patch.backup_ciphertext=seal(fresh);
   }
   const isSecretAlphabet=row.id==='10000000-0000-4000-8000-000000000003'||String(row.title||'').toLowerCase().includes('secret alphabet');
   if(isSecretAlphabet && typeof row.question==='string' && (row.question.includes('MRNHU')||row.question.includes('VWDII'))) {
    patch.question=ELDERGLYPH_STAGE4;
   }
   if((row.id==='10000000-0000-4000-8000-000000000005'||row.position===5) && typeof row.clue==='string' && row.clue.includes('One last checkpoint')) {
    patch.clue=ELDERGLYPH_STAGE5;
   }
   if(Object.keys(patch).length>0) {
    const {error:upErr}=await db.from('stages').update(patch).eq('id',row.id);
    assertDb(upErr);
   }
  }
  return;
 }
 const rows=TEST_STAGES.map(s=>{
  const qr=newCheckpoint();
  const backup=newBackupCode();
  return {
   id:s.id,position:s.position,title:s.title,suit:s.suit,location_label:s.location,
   clue:s.clue,hint:s.hint,question:s.question,
   answer_hash:hashAnswer(s.answer),answer_ciphertext:seal(s.answer),
   qr_hash:hashCheckpoint(qr),qr_ciphertext:seal(qr),
   backup_hash:hashCheckpoint(backup),backup_ciphertext:seal(backup),
   staff_only:false,enabled:true
  };
 });
 const {error:insertError}=await db.from('stages').upsert(rows,{onConflict:'id',ignoreDuplicates:true});
 assertDb(insertError);
}

export async function stages() {
 await ensureTestStages();
 const {data,error}=await db.from('stages').select('*').eq('enabled',true).order('position').order('id');
 assertDb(error); return data||[];
}
export async function currentStage(teamId:string) {
 const ss=await stages();
 const {data:p,error}=await db.from('stage_progress').select('stage_id,checkpoint_verified_at,completed_at,hint_used_at')
 .eq('team_id',teamId);
 assertDb(error);
 const completed=new Set((p||[]).filter(x=>x.completed_at).map(x=>x.stage_id));
 return {ss,progress:p||[],completed,stage:ss.find(s=>!completed.has(s.id))||null};
}
export async function limit(r:NextRequest,prefix:string,max:number,windowSeconds=600,extra='') {
 const ip=r.headers.get('x-real-ip')||r.headers.get('x-forwarded-for')?.split(',')[0]||'unknown';
 const key=sha(prefix+':'+ip+':'+extra);
 const {data,error}=await db.rpc('consume_rate_limit',{p_key:key,p_limit:max,p_window_seconds:windowSeconds});
 assertDb(error);
 if(!data) throw new ApiError(429,'Too many attempts. Try again a little later.');
}
export async function audit(admin:string,actionName:string,opts:{team_id?:string;stage_id?:string;reason?:string}={}) {
 const {error}=await db.from('audit_log').insert({admin_id:admin,action:actionName,...opts});
 assertDb(error);
}
export function siteUrl(r:NextRequest){
 return (process.env.NEXT_PUBLIC_SITE_URL||new URL(r.url).origin).replace(/\/$/,'');
}
