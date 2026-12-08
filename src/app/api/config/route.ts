import { action,db,assertDb,ensureTestStages,json } from '@/lib/server';
import { getHuntOpenAtIso, isHuntOpen } from '@/lib/launch';
export const GET=action(async()=>{
 await ensureTestStages();
 const {count,error}=await db.from('stages').select('id',{count:'exact',head:true}).eq('enabled',true);
 assertDb(error);
 const {data:settings,error:se}=await db.from('game_settings').select('help_phone').eq('id',1).single();
 assertDb(se);
 const now=Date.now(),huntOpenAt=getHuntOpenAtIso();
 return json({totalStages:count??0,helpPhone:settings?.help_phone||'',huntOpenAt,huntOpen:isHuntOpen(now,huntOpenAt),serverNow:new Date(now).toISOString()});
});
