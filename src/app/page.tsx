'use client';

import { useState,useEffect,useCallback,useMemo,useRef } from 'react';
import {
 ArrowRight,ArrowUpRight,Check,CheckCircle2,ChevronLeft,ChevronRight,Clock3,Copy,Crown,Download,Eye,
 HelpCircle,LockKeyhole,LogOut,Minus,Plus,RefreshCw,ScanLine,ShieldCheck,Sparkles,Trophy,X
} from 'lucide-react';
import { captainPhoneSchema } from '@/lib/team-input';
import { DEFAULT_HUNT_OPEN_AT, HUNT_OPEN_LABEL } from '@/lib/launch';
import { downloadVictoryCard } from '@/lib/victory-card';
import { sound } from '@/lib/sound';
import QrScanner from '@/components/QrScanner';
import { ElderglyphBoard, parseElderglyph } from '@/components/ElderglyphRunes';
import { JokerArtwork, CollectionCard, LeaderboardArtwork, PlayingCardArtwork } from '@/components/HuntArtwork';
import { HuntDialog,HuntHeader,HuntStory,HuntTabs,JokerLoader,JokerOrbit,suits,type HuntOverlay,type HuntTheme,type HuntView } from '@/components/HuntIntro';

type Stage={
 id:string;position:number;title:string;suit:string;clue:string;
 staffOnly:boolean;checkpointVerified:boolean;hintUsed:boolean;question:string|null
};
type Game={
 team:{name:string;leaderName?:string;memberNames?:string[];startedAt:string|null;startedPauseSeconds:number;finishedAt:string|null};
 paused:boolean;pausedAt:string|null;pausedTotalSeconds:number;
 huntOpenAt?:string;huntOpen?:boolean;serverNow?:string;
 notStarted:boolean;total:number;
 completed:{id:string;title:string;suit:string;position:number}[];
 stage:Stage|null
};
type Rank={rank:number;name:string;stages:number;finished:boolean;elapsedSeconds:number|null;total:number};
type Celebration={position:number;title:string;suit:string;isFinal:boolean;leaving?:boolean};
const pads=(n:number)=>String(n).padStart(2,'0');
function duration(sec:number) {
 const t=Math.max(0,Math.floor(sec));return `${pads(Math.floor(t/3600))}:${pads(Math.floor(t/60)%60)}:${pads(t%60)}`;
}
async function send(url:string,body:unknown,method='POST'){
 const r=await fetch(url,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store'});
 const data=await r.json().catch(()=>({error:'Unexpected server response.'}));
 if(!r.ok)throw new Error(data.error||'Something went wrong. Please try again.');
 return data;
}
function Card({suit,index,complete,active}:{
 suit:string;index:number;complete:boolean;active:boolean
}){
 return <CollectionCard rank={index+1} suit={suit.replace(/\uFE0E/g,'')} complete={complete} active={active}/>;
}

const confettiSuits=['♠','♥','♦','♣','✦'];
function Confetti(){return <div className="confetti-field victory-confetti" aria-hidden="true">
 {Array.from({length:40},(_,i)=>{
  const isSuit=i%4===0;
  const drift=((i%5)-2)*22;
  return <i key={i} className={isSuit?'confetti-suit':'confetti-ribbon'} style={{
   '--x':`${(i*31+5)%96}%`,
   '--delay':`${-((i*17)%38)/10}s`,
   '--fall':`${3.6+(i%5)*0.55}s`,
   '--rotate':`${(i*67)%360}deg`,
   '--drift':`${drift}px`
  } as React.CSSProperties}>{isSuit?confettiSuits[i%confettiSuits.length]:''}</i>;
 })}
 </div>}

function CelebrationOverlay({item,onDone}:{item:Celebration;onDone:()=>void}){
 const cleanSuit=item.suit.replace(/\uFE0E/g,'');
 return <div className={'hunt-celebration'+(item.leaving?' is-leaving':'')} role="status" aria-live="polite" onClick={onDone}>
  <div className="celebration-card-panel" onClick={e=>e.stopPropagation()}>
   <div className="celebration-card-flip">
    <div className="celebration-card-inner">
     <div className="celebration-card-face celebration-card-back"><PlayingCardArtwork rank={item.position} suit={cleanSuit} back/></div>
     <div className="celebration-card-face celebration-card-front"><PlayingCardArtwork rank={item.position} suit={cleanSuit}/></div>
    </div>
   </div>
   <div className="celebration-copy">
    <p className="celebration-kicker">{item.isFinal?'FINAL CARD CLAIMED':'CARD '+pads(item.position)+' COLLECTED'}</p>
    <h2>CORRECT ANSWER!</h2>
    <p className="celebration-sub">{item.title}</p>
   </div>
   <button type="button" className="hunt-button hunt-yellow celebration-continue" onClick={onDone}>
    {item.isFinal?'SEE VICTORY':'NEXT CLUE'} <ArrowRight size={16} aria-hidden/>
   </button>
  </div>
 </div>;
}
export default function Home(){
 const [view,updateView]=useState<HuntView>('home'),[game,setGame]=useState<Game|null>(null),
 [loading,setLoading]=useState(true),[serverError,setServerError]=useState(''),
 [helpPhone,setHelpPhone]=useState(''),
 [publicStageCount,setPublicStageCount]=useState(5),
 [huntOpenAt,setHuntOpenAt]=useState(DEFAULT_HUNT_OPEN_AT),
 [clockOffset,setClockOffset]=useState(0),
 [ranks,setRanks]=useState<Rank[]>([]),[registerMode,setRegisterMode]=useState<'new'|'rejoin'>('new'),
 [name,setName]=useState(''),[leader,setLeader]=useState(''),[captainPhone,setCaptainPhone]=useState(''),[memberName,setMemberName]=useState(''),[size,setSize]=useState(3),
 [accessInput,setAccessInput]=useState(''),[newCode,setNewCode]=useState(''),
 [working,setWorking]=useState(false),[notice,setNotice]=useState(''),
 [victoryFlipped,setVictoryFlipped]=useState(false),
 [huntPanel,setHuntPanel]=useState<'clue'|'checkpoint'>('clue'),
 [scanning,setScanning]=useState(false),[codeInput,setCodeInput]=useState(''),
 [scanned,setScanned]=useState(''),[answer,setAnswer]=useState(''),
[clock,setClock]=useState(Date.now()),
 [overlay,setOverlay]=useState<HuntOverlay|null>(null),[formError,setFormError]=useState(''),
 [copied,setCopied]=useState(false),[rankPage,setRankPage]=useState(0),[rankPageSize,setRankPageSize]=useState(5);
 useEffect(()=>{const resize=()=>setRankPageSize(window.innerHeight<700?3:5);resize();window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize);},[]);
 const [targetView,setTargetView]=useState<HuntView>('home');
 const [pagePhase,setPagePhase]=useState<'enter'|'exit'>('enter');
 const [pageDirection,setPageDirection]=useState(1);
 const [celebration,setCelebration]=useState<Celebration|null>(null);
 const [justCollected,setJustCollected]=useState<number|null>(null);
 const [shakeTarget,setShakeTarget]=useState<'code'|'answer'|null>(null);
 const [loadingLabel,setLoadingLabel]=useState('DEALING THE DECK…');
 const [savingCard,setSavingCard]=useState(false);
 const [theme,setThemeState]=useState<HuntTheme>('dark');
 const [musicOn,setMusicState]=useState(false);
 const [sfxOn,setSfxState]=useState(true);
 const setTheme=(next:HuntTheme)=>{
  setThemeState(next);
  try{localStorage.setItem('jh-theme',next);}catch{}
 };
 const setMusic=(next:boolean)=>{
  setMusicState(next);
  try{localStorage.setItem('jh-music',next?'1':'0');}catch{}
 };
 const setSfx=(next:boolean)=>{
  setSfxState(next);
  try{localStorage.setItem('jh-sfx',next?'1':'0');}catch{}
 };
 useEffect(()=>{
  try{
   const savedTheme=localStorage.getItem('jh-theme');
   if(savedTheme==='dark'||savedTheme==='light')setThemeState(savedTheme);
   const savedMusic=localStorage.getItem('jh-music');
   if(savedMusic==='1')setMusicState(true);
   const savedSfx=localStorage.getItem('jh-sfx');
   if(savedSfx==='0')setSfxState(false);
  }catch{}
 },[]);
 useEffect(()=>{
  document.documentElement.dataset.theme=theme;
 },[theme]);
 useEffect(()=>{
  sound.setSfxEnabled(sfxOn);
 },[sfxOn]);
 useEffect(()=>{
  sound.setMusicEnabled(musicOn);
 },[musicOn]);
 useEffect(()=>{
  const unlock=()=>sound.unlockAudio();
  window.addEventListener('pointerdown',unlock,{passive:true});
  window.addEventListener('keydown',unlock,{passive:true});
  return()=>{
   window.removeEventListener('pointerdown',unlock);
   window.removeEventListener('keydown',unlock);
  };
 },[]);
 const navigationTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const celebrationTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const collectedTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const shakeTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const celebrationExitTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>()=>{
  if(navigationTimer.current)clearTimeout(navigationTimer.current);
  if(celebrationTimer.current)clearTimeout(celebrationTimer.current);
  if(celebrationExitTimer.current)clearTimeout(celebrationExitTimer.current);
  if(collectedTimer.current)clearTimeout(collectedTimer.current);
  if(shakeTimer.current)clearTimeout(shakeTimer.current);
 },[]);
 function dismissCelebration(){
  if(celebrationTimer.current){clearTimeout(celebrationTimer.current);celebrationTimer.current=null;}
  if(celebrationExitTimer.current)return;
  setCelebration(curr=>curr?{...curr,leaving:true}:null);
  celebrationExitTimer.current=setTimeout(()=>{
   setCelebration(null);celebrationExitTimer.current=null;
  },240);
 }
 function triggerCelebration(next:Celebration,ms:number){
  if(celebrationTimer.current)clearTimeout(celebrationTimer.current);
  if(celebrationExitTimer.current){clearTimeout(celebrationExitTimer.current);celebrationExitTimer.current=null;}
  setCelebration({...next,leaving:false});
  celebrationTimer.current=setTimeout(()=>{celebrationTimer.current=null;dismissCelebration();},ms);
 }
 function triggerShake(target:'code'|'answer'){
  if(shakeTimer.current)clearTimeout(shakeTimer.current);
  setShakeTarget(null);
  requestAnimationFrame(()=>{
   setShakeTarget(target);
   shakeTimer.current=setTimeout(()=>{setShakeTarget(null);shakeTimer.current=null;},440);
  });
 }
 function setView(next:HuntView){
  if(navigationTimer.current)clearTimeout(navigationTimer.current);
  if(next===view){setTargetView(next);setPagePhase('enter');return;}
  sound.play('nav');
  const order={home:0,leaderboard:1,register:2,game:2};
  setPageDirection(order[next]>=order[view]?1:-1);
  setTargetView(next);
  setPagePhase('exit');
  navigationTimer.current=setTimeout(()=>{
   updateView(next);setPagePhase('enter');navigationTimer.current=null;
  },180);
 }
 const refresh=useCallback(async()=>{
  const res=await fetch('/api/state',{cache:'no-store'}).catch(()=>null);
  if(!res){setServerError('Could not connect to the game.');setLoading(false);return;}
  if(res.status===401){setGame(null);setServerError('');setLoading(false);return;}
  const data=await res.json().catch(()=>({error:'Could not read the server response.'}));
  if(!res.ok){setServerError(data.error||'Backend unavailable.');setLoading(false);return;}
  if(typeof data.huntOpenAt==='string')setHuntOpenAt(data.huntOpenAt);
  if(typeof data.serverNow==='string'){const parsed=Date.parse(data.serverNow);if(!Number.isNaN(parsed))setClockOffset(parsed-Date.now());}
  setGame(data);setServerError('');setLoading(false);
 },[]);
 useEffect(()=>{void refresh();
  fetch('/api/config',{cache:'no-store'}).then(r=>r.json()).then(d=>{
   if(typeof d.helpPhone==='string')setHelpPhone(d.helpPhone);
   if(typeof d.totalStages==='number'&&d.totalStages>0)setPublicStageCount(d.totalStages);
   if(typeof d.huntOpenAt==='string')setHuntOpenAt(d.huntOpenAt);
   if(typeof d.serverNow==='string'){const parsed=Date.parse(d.serverNow);if(!Number.isNaN(parsed))setClockOffset(parsed-Date.now());}
  }).catch(()=>{});
 },[refresh]);
 const huntOpenAtMs=useMemo(()=>{const t=Date.parse(huntOpenAt);return Number.isNaN(t)?0:t;},[huntOpenAt]);
 const effectiveNow=clock+clockOffset;
 const secondsUntilOpen=Math.max(0,Math.ceil((huntOpenAtMs-effectiveNow)/1000));
 const huntOpen=effectiveNow>=huntOpenAtMs;
 const wasLockedRef=useRef(!huntOpen);
 useEffect(()=>{
  const needsCountdown=!huntOpen;
  const needsGameTimer=view==='game'&&!!game?.team.startedAt&&!game.team.finishedAt&&!game.paused;
  if(!needsCountdown&&!needsGameTimer)return;
  setClock(Date.now());
  const timer=setInterval(()=>setClock(Date.now()),1000);
  return()=>clearInterval(timer);
 },[huntOpen,view,game?.team.startedAt,game?.team.finishedAt,game?.paused]);
 useEffect(()=>{
  if(!huntOpen){wasLockedRef.current=true;return;}
  if(wasLockedRef.current){
   wasLockedRef.current=false;
   const t=setTimeout(()=>{void refresh();},350);
   return()=>clearTimeout(t);
  }
 },[huntOpen,refresh]);
 // Keep the pause state and organizer recovery decisions current on open game screens.
 useEffect(()=>{
  if(!game||view!=='game')return;
  const timer=setInterval(()=>void refresh(),10000);
  return()=>clearInterval(timer);
 },[!!game,view,refresh]);
 useEffect(()=>{
  if(view==='leaderboard'){
   let stopped=false;
   const load=async()=>{try{
    const r=await fetch('/api/leaderboard',{cache:'no-store'});
    if(!r.ok)throw new Error();
    const d=await r.json();if(!stopped)setRanks(d.rows||[]);
   }catch{if(!stopped)setNotice('Leaderboard unavailable; try again soon.');}};
   void load();const interval=setInterval(load,15000);
   return()=>{stopped=true;clearInterval(interval);};
  }
 },[view]);
 useEffect(()=>{
  try{
   const qs=new URLSearchParams(window.location.search);
   const cp=qs.get('checkpoint');
   if(cp){
    setScanned(cp);
    updateView('game');setTargetView('game');setPagePhase('enter');
    const st=qs.get('stage');
    if(st)sessionStorageSetSafe('qr-stage',st);
    else sessionStorageRemoveSafe('qr-stage');
    window.history.replaceState(null,'',window.location.pathname);
   }
  }catch{}
 },[]);
 useEffect(()=>{setAnswer('');setCodeInput('');setHuntPanel('clue');},[game?.stage?.id]);
 useEffect(()=>{if(scanned)setHuntPanel('checkpoint');},[scanned]);
 useEffect(()=>{if(game?.stage?.checkpointVerified)setHuntPanel('checkpoint');},[game?.stage?.checkpointVerified,game?.stage?.id]);
 async function register(){
  setFormError('');
  if(name.trim().length<2){
   setFormError(name.trim()?'Use at least two characters for your team name.':'Give your team a name first.');
   return;
  }
  if(registerMode==='new'&&leader.trim().length<2){
   setFormError(leader.trim()?'Use at least two characters for the team leader.':'Add the team leader’s name.');
   return;
  }
  if(registerMode==='new'&&!captainPhoneSchema.safeParse(captainPhone).success){setFormError('Add a valid captain phone number, including country code, so organizers can contact you about prizes.');return;}
  if(registerMode==='rejoin'&&memberName.trim().length<2){setFormError('Enter your name or username (at least two characters).');return;}
  if(registerMode==='rejoin'&&!accessInput.trim()){
   setFormError('Enter your rejoin code.');
   return;
  }
  setLoadingLabel(registerMode==='new'?'CREATING YOUR TEAM…':'REJOINING TEAM…');
  setWorking(true);
  try{
   const data=await send(registerMode==='new'?'/api/team/register':'/api/team/rejoin',
    registerMode==='new'?{teamName:name,leaderName:leader,captainPhone,size}:
    {teamName:name,accessCode:accessInput,memberName});
   await refresh();
   if(data.accessCode){sound.play('verify');setNewCode(data.accessCode);}
   else {sound.play('verify');setAccessInput('');setView('game');setNotice('Your team is back in the game!');}
  }catch(e){sound.play('error');setFormError((e as Error).message);}
  finally{setWorking(false);}
 }
 const verify=useCallback(async(value:string,method:'qr'|'backup')=>{
  if(!game?.stage)return;
  const current=game.stage;
  setLoadingLabel('VERIFYING QR CODE…');
  setWorking(true);setNotice('');
  try{
   const data=await send('/api/checkpoint',{stageId:current.id,value,method});
   await refresh();sound.play('verify');setNotice(data.message);setScanned('');setCodeInput('');sessionStorageRemoveSafe('qr-stage');
  }catch(e){sound.play('error');setNotice((e as Error).message);if(method==='backup')triggerShake('code');}
  finally{setWorking(false);}
 },[game?.stage,refresh]);
 const onScan=useCallback((qr:string)=>{
  setScanning(false);setScanned(qr);
  try{const url=new URL(qr);const id=url.searchParams.get('stage');if(id)sessionStorageSetSafe('qr-stage',id);else sessionStorageRemoveSafe('qr-stage');}
  catch{sessionStorageRemoveSafe('qr-stage');}
 },[]);
 async function solve(){
  if(!game?.stage)return;
  const solved=game.stage;
  const isFinal=game.completed.length+1>=game.total;
  setLoadingLabel('CHECKING YOUR CODE…');
  setWorking(true);setNotice('');
  try{
   const res=await send('/api/challenge',{stageId:solved.id,answer});
   await refresh();setAnswer('');setNotice(res.message);
   sound.play(isFinal?'victory':'success');
   if(collectedTimer.current)clearTimeout(collectedTimer.current);
   setJustCollected(solved.position);
   collectedTimer.current=setTimeout(()=>{setJustCollected(null);collectedTimer.current=null;},2800);
   triggerCelebration({position:solved.position,title:solved.title,suit:solved.suit,isFinal},3400);
  }catch(e){sound.play('error');setNotice((e as Error).message);triggerShake('answer');}
  finally{setWorking(false);}
 }
 async function startHunt(){
  setLoadingLabel('STARTING THE CLOCK…');
  setWorking(true);setNotice('');
  try{await send('/api/team/start',{});await refresh();sound.play('verify');setNotice('The clock is ticking. Let the games begin!');}
  catch(e){sound.play('error');setNotice((e as Error).message);}
  finally{setWorking(false);}
 }
 async function logout(){
  setLoadingLabel('LEAVING TEAM…');
  setWorking(true);
  try{await send('/api/team/logout',{});sound.play('close');setGame(null);setNewCode('');setNotice('');setView('home');}
  catch(e){sound.play('error');setNotice((e as Error).message);}
  finally{setWorking(false);}
 }
 useEffect(()=>{
  if(!copied)return;
  const timer=setTimeout(()=>setCopied(false),1600);
  return()=>clearTimeout(timer);
 },[copied]);
 async function copyCode(){
  try{await navigator.clipboard.writeText(newCode);sound.play('copy');setCopied(true);setFormError('');}
  catch{sound.play('error');setFormError('Could not copy automatically. Select and copy the code above.');}
 }
 async function resetRegistration(){
  setLoadingLabel('RESETTING TEAM…');
  setWorking(true);setFormError('');setNotice('');
  try{
   await send('/api/team/logout',{});
   sound.play('close');
   setGame(null);setNewCode('');setName('');setLeader('');setCaptainPhone('');setMemberName('');setAccessInput('');
   setSize(3);setRegisterMode('new');setCopied(false);
  }catch(err){sound.play('error');setFormError((err as Error).message);}
  finally{setWorking(false);}
 }
 const joinHunt=()=>setView(game&&!newCode?'game':'register');
 const topRanks=ranks.slice(0,3);
 const podiumOrder=topRanks.length===3?[topRanks[1],topRanks[0],topRanks[2]]:topRanks;
 const restRanks=ranks.slice(3);
 const rankPages=Math.max(1,Math.ceil(restRanks.length/rankPageSize));
 const currentRankPage=Math.min(rankPage,rankPages-1);
 const finishedTeams=ranks.filter(row=>row.finished).length;
 const myRankRow=game?.team.name?ranks.find(row=>row.name===game.team.name):undefined;
 const elapsed=game?.team.startedAt?duration(
  ((game.paused&&game.pausedAt?new Date(game.pausedAt).getTime():clock)-
  new Date(game.team.startedAt).getTime())/1000
  -game.pausedTotalSeconds+game.team.startedPauseSeconds
 ):'00:00:00';
 const complete=!!game&&huntOpen&&!game.notStarted&&!game.stage&&game.total>0;
 const result=ranks.find(row=>row.name===game?.team.name&&row.finished);
 const crewMembers=useMemo(()=>{
  if(!game?.team)return [] as string[];
  const list=game.team.memberNames?.length?game.team.memberNames:game.team.leaderName?[game.team.leaderName]:[];
  return Array.from(new Set(list.map(m=>m.trim()).filter(Boolean)));
 },[game?.team]);
 async function saveVictoryCard(){
  if(!game)return;
  setLoadingLabel('SAVING VICTORY CARD…');
  setSavingCard(true);
  try{
   const finishTime=result?.elapsedSeconds!=null?duration(result.elapsedSeconds):elapsed;
   await downloadVictoryCard({
    teamName:game.team.name,
    members:crewMembers,
    elapsedLabel:finishTime,
    rankLabel:result?'#'+result.rank:'FINISHED',
    totalCards:game.total
   });
   sound.play('copy');
   setNotice('Victory card saved to your files!');
  }catch(err){sound.play('error');setNotice((err as Error).message||'Could not save victory card.');}
  finally{setSavingCard(false);}
 }
 useEffect(()=>{
  if(!complete||view!=='game')return;
  let stopped=false;
  const load=async()=>{try{const r=await fetch('/api/leaderboard',{cache:'no-store'});if(!r.ok)return;const d=await r.json();if(!stopped)setRanks(d.rows||[]);}catch{}};
  void load();const t=setInterval(load,10000);return()=>{stopped=true;clearInterval(t);};
 },[complete,view]);
 const fill=game&&game.total?Math.round((game.completed.length/game.total)*100):0;
 const qrStageMatch=!game?.stage||!sessionStorageSafe('qr-stage')||sessionStorageSafe('qr-stage')===game.stage.id;
 const autoVerifiedRef=useRef('');
 useEffect(()=>{
  if(!scanned){autoVerifiedRef.current='';return;}
  if(!huntOpen||!game?.stage||game.stage.checkpointVerified||game.paused||working||!qrStageMatch)return;
  const key=`${game.stage.id}:${scanned}`;
  if(autoVerifiedRef.current===key)return;
  autoVerifiedRef.current=key;
  void verify(scanned,'qr');
 },[scanned,huntOpen,game?.stage,game?.paused,working,qrStageMatch,verify]);
 const collection=useMemo(()=>Array.from({length:game?.total||5},(_,i)=>{
  const collected=game?.completed.find(s=>s.position===i+1);
  const active=huntOpen&&game?.stage?.position===i+1;
  return {index:i,done:!!collected,active,suit:collected?.suit||(active?game?.stage?.suit:suits[i%suits.length])||'★'};
 }),[game,huntOpen]);
 return <div className={'hunt-app hunt-app-' + targetView} data-theme={theme}>
  <HuntHeader onStory={() => setView('home')} onSettings={() => { sound.play('open'); setOverlay('settings'); }}/>
  <main key={view} className={'hunt-main hunt-main-' + view + ' page-' + pagePhase} style={{'--page-direction':pageDirection} as React.CSSProperties} aria-busy={pagePhase==='exit'}>
  {view==='home'&&<HuntStory joined={!!game && !newCode} count={publicStageCount} showFlipHint={huntOpen && game?.stage?.position===5} huntOpen={huntOpen} openLabel={HUNT_OPEN_LABEL} onJoin={joinHunt} onOverlay={setOverlay}/>}

  {view==='register'&&<section className="hunt-join hunt-grid">
   <div className="join-frame">
    <div className="join-heading">
     <p className="hunt-label"><span aria-hidden>♠︎</span> {!huntOpen ? `REGISTRATION OPEN · HUNT STARTS ${HUNT_OPEN_LABEL}` : 'PLAY YOUR HAND'}</p>
     <h1>EVERY GREAT HUNT<br/>STARTS WITH A <em>TEAM.</em></h1>
    </div>
    <div className="join-card">
     {newCode ? <div key="join-success" className="join-success checkpoint-view-enter">
      <p className="hunt-label"><span aria-hidden>★︎</span> {!huntOpen ? `REGISTERED · HUNT OPENS ${HUNT_OPEN_LABEL}` : "YOU'RE IN THE GAME"}</p>
      <h2>{game?.team.name || name.trim()}</h2>
      <p>{size} players. Share this code with your teammates. Each person joins with their own name or username.{!huntOpen ? ` The hunt automatically unlocks at ${HUNT_OPEN_LABEL}.` : ''}</p>
      <div className="join-code"><strong>{newCode}</strong><button type="button" onClick={() => void copyCode()}>
       {copied ? <Check size={16} aria-hidden/> : <Copy size={16} aria-hidden/>}{copied ? 'COPIED' : 'COPY'}
      </button></div>
      {formError && <p className="hunt-error" role="alert">{formError}</p>}
      <button className="hunt-button hunt-yellow" onClick={() => { setNewCode(''); setView('game'); }}>
       {!huntOpen ? 'OPEN TEAM LOBBY' : 'CONTINUE TO MY HUNT'} <ArrowRight size={18} aria-hidden/>
      </button>
      <button className="hunt-button hunt-outline" onClick={() => setView('leaderboard')}>SEE THE LEADERBOARD <Trophy size={17} aria-hidden/></button>
      <button className="join-reset" disabled={working} onClick={() => void resetRegistration()}>Start over with a new team</button>
     </div> : <>
      <h2>ASSEMBLE YOUR CREW.</h2>
      <div className="join-segment" role="group" aria-label="Team access">
       <button aria-pressed={registerMode==='new'} onClick={() => { sound.play('click'); setRegisterMode('new'); setFormError(''); }}>New team</button>
       <button aria-pressed={registerMode==='rejoin'} onClick={() => { sound.play('click'); setRegisterMode('rejoin'); setFormError(''); }}>Join / rejoin</button>
      </div>
      <form key={registerMode} className="hunt-form checkpoint-view-enter" noValidate onSubmit={event => { event.preventDefault(); void register(); }}>
       <label>TEAM NAME<input value={name} onChange={event => { setName(event.target.value); setFormError(''); }} placeholder="The Wild Cards" maxLength={45}/></label>
       {registerMode==='new' ? <>
        <label>CAPTAIN&apos;S NAME OR USERNAME<input value={leader} onChange={event => { setLeader(event.target.value); setFormError(''); }} placeholder="Your name" maxLength={70} autoComplete="name"/></label>
        <label>CAPTAIN&apos;S PHONE NUMBER<input type="tel" inputMode="tel" autoComplete="tel" value={captainPhone} onChange={event=>{setCaptainPhone(event.target.value);setFormError('');}} placeholder="Include your country code" maxLength={30}/><small>Organizers only — used for hunt support and prize collection.</small></label>
        <div className="join-player-row">
         <span id="join-player-label">PLAYERS · MAX 4</span>
         <div className="join-stepper" role="group" aria-labelledby="join-player-label">
          <button type="button" aria-label="Remove one player" disabled={size<=2} onClick={() => { sound.play('click'); setSize(size-1); }}><Minus size={18} aria-hidden/></button>
          <output aria-live="polite" aria-label="Players">{size}</output>
          <button type="button" aria-label="Add one player" disabled={size>=4} onClick={() => { sound.play('click'); setSize(size+1); }}><Plus size={18} aria-hidden/></button>
         </div>
        </div>
       </> : <><label>YOUR NAME OR USERNAME<input value={memberName} onChange={event=>{setMemberName(event.target.value);setFormError('');}} placeholder="Use the same name each time" maxLength={70} autoComplete="nickname"/></label><label>TEAM CODE<input className="join-rejoin-code" value={accessInput} onChange={event => { setAccessInput(event.target.value.toUpperCase()); setFormError(''); }}
        placeholder="XXXX-XXXX" maxLength={32} autoCapitalize="characters" autoComplete="off" spellCheck={false}/></label></>}
       <button className="hunt-button hunt-blue" disabled={working} type="submit">
        {working ? 'ONE MOMENT…' : registerMode==='new' ? 'CREATE MY TEAM' : 'JOIN / REJOIN TEAM'} <ArrowRight size={18} aria-hidden/>
       </button>
       {formError ? <p className="hunt-error" role="alert">{formError}</p>
        : <p className="join-privacy"><ShieldCheck size={16} aria-hidden/> Names, captain phone numbers and team codes stay off the public leaderboard.</p>}
      </form>
     </>}
    </div>
   </div>
  </section>}
  {view==='game'&&<section className="inner-page game-page">
   <div className="layout-wide">
    {!game?<div className="empty-state checkpoint-stage-enter"><span>♠</span><h2>YOUR HAND IS EMPTY.</h2><p>You need a team before the cards can be dealt.</p>
      <button className="btn btn-yellow" onClick={()=>setView('register')}>Register or rejoin <ArrowRight/></button></div>
    :complete?<div className="victory-reworked checkpoint-stage-enter">
      <Confetti/>
      <div className="victory-heading"><p>THE FINAL CARD IS YOURS</p><h1>YOU OUTSMARTED<br/><em>THE JOKER.</em></h1></div>
      <div className="victory-joker-stage">
       <JokerOrbit className="victory-joker-orbit"/>
       <div className="victory-joker-levitate">
        <button className="victory-joker" type="button" aria-label="Flip your winning Joker card" aria-pressed={victoryFlipped}
         onClick={()=>{sound.play('flip');setVictoryFlipped(v=>!v);}}>
         <span className="victory-joker-inner"><span className="victory-joker-front"><JokerArtwork/></span><span className="victory-joker-back"><b>HUNT<br/>COMPLETE.</b><strong>{game.team.name}</strong>{crewMembers.length>0&&<span className="victory-back-crew">{crewMembers.join(' · ')}</span>}<small>THE JOKER CONCEDES.</small></span></span>
        </button>
       </div>
      </div>
      <p className="victory-flip-prompt">Tap the Joker to turn your final card.</p>
      <div className="victory-summary-card">
       <div className="victory-team-block">
        <span className="victory-mini-label">WINNING TEAM</span>
        <strong className="victory-team-title">{game.team.name}</strong>
       </div>
       {crewMembers.length>0&&<div className="victory-crew">
        {crewMembers.map((member,idx)=><span key={member} className="victory-member-pill">{idx===0?'★ ':'✦ '}{member}</span>)}
       </div>}
       <div className="victory-result">
        <div><span>YOU FINISHED IN</span><strong>{result?.elapsedSeconds!=null?duration(result.elapsedSeconds):elapsed}</strong></div>
        <div><span>CURRENT PLACE</span><strong>{result?'#'+result.rank:'Checking…'}</strong></div>
       </div>
      </div>
      <div className="victory-menu">
       <button className="btn btn-yellow" disabled={savingCard} onClick={()=>void saveVictoryCard()}><Download size={17}/> {savingCard?'Saving…':'Save victory card'}</button>
       <button className="btn btn-outline" onClick={()=>setView('leaderboard')}><Trophy size={16}/> Leaderboard</button>
      </div>
    </div>:<div className="dashboard">
     <div className="dashboard-header">
      <div><span className="eyebrow">WELCOME TO THE GAME,</span>
       <h1>{game.team.name}<span> ✦</span></h1>
       </div>
      <button className="hunt-refresh" onClick={()=>{sound.play('click');void refresh();}} aria-label="Refresh hunt after organizer assistance"><RefreshCw size={18}/></button><div className="game-timer"><Clock3 size={18}/><div><small>YOUR HUNT TIME</small><strong>{elapsed}</strong></div></div>
     </div>
     {game.paused&&<div className="paused-banner"><LockKeyhole/> Hunt paused by organizers.</div>}
     <div className="dashboard-grid">
      <div className="dashboard-main">
       <div className="collection-panel">
        <div className="collection-header"><div><span className="eyebrow dark-kicker">YOUR COLLECTION</span><h2>THE {game.total}-CARD CHALLENGE</h2></div>
         <span className="completion-count">{game.completed.length} / {game.total} COLLECTED</span></div>
        <div className="progress-track"><div style={{width:`${fill}%`}}/></div>
        <div className="cards-row">{collection.map(c=><div key={c.index} className={'card-slot'+(justCollected===c.index+1?' card-slot-celebrate':'')}>
         <Card index={c.index} suit={c.suit} complete={c.done} active={c.active}/>
         <span>{c.done?'FOUND':c.active?'IN PLAY':'LOCKED'}</span>
        </div>)}</div>
       </div>
       {!huntOpen?<div className="start-panel launch-wait-panel checkpoint-stage-enter">
        <span className="eyebrow dark-kicker">★ REGISTRATION CONFIRMED · OPENS {HUNT_OPEN_LABEL}</span>
        <h2>YOU&apos;RE IN THE DECK.</h2>
        <p>Registration is open now. The hunt unlocks automatically at {HUNT_OPEN_LABEL} — stay right here and your Start button will activate as soon as the countdown hits zero.</p>
        <div className="launch-countdown" role="timer" aria-live="off">
         <span>HUNT STARTS IN</span>
         <strong>{duration(secondsUntilOpen)}</strong>
         <small>AUTOMATICALLY UNLOCKS AT {HUNT_OPEN_LABEL}</small>
        </div>
        <button className="btn btn-yellow" disabled>
         <LockKeyhole size={18}/> Hunt unlocks at {HUNT_OPEN_LABEL}
        </button>
       </div>:<>
       {game.notStarted&&<div className="start-panel checkpoint-stage-enter">
        <span className="eyebrow dark-kicker">★ YOUR DECK IS READY</span>
        <h2>READY TO START THE CLOCK?</h2>
        <p>Start when your team is ready. Your timer begins then.</p>
        <button className="btn btn-yellow" disabled={working||game.paused} onClick={()=>void startHunt()}>
         {working?'Preparing the deck…':'Begin the hunt'} <ArrowRight size={19}/></button>
       </div>}
       {game.stage&&<div key={game.stage.id} className={"stage-panel checkpoint-stage-enter hunt-panel-"+huntPanel}>
        <div className="stage-head"><div className="stage-number">0{game.stage.position}</div>
         <div><span className="eyebrow">YOUR CURRENT MISSION</span><h2>{game.stage.title}</h2></div>
        <div className="stage-suit" aria-hidden>{game.stage.suit+'\uFE0E'}</div></div>
        <div className="mission-tabs" role="group" aria-label="Current mission panel">
         <button aria-pressed={huntPanel==='clue'} onClick={()=>{sound.play('click');setHuntPanel('clue');}}><Eye size={15}/> Find QR</button>
         <button aria-pressed={huntPanel==='checkpoint'} onClick={()=>{sound.play('click');setHuntPanel('checkpoint');}}><ScanLine size={15}/>{game.stage.checkpointVerified?'Enter code':'Scan QR'}</button>
        </div>
        {huntPanel==='clue'&&<div key={'clue-'+game.stage.id} className="mission-clue checkpoint-view-enter">
         {(()=>{
          const clueGlyph=parseElderglyph(game.stage.clue)||(game.stage.position===5?parseElderglyph('[ELDERGLYPH:SECURITY OFFICE UNDER PLANT]'):null);
          return clueGlyph ? <ElderglyphBoard tokens={clueGlyph.tokens}/> : <div className="clue-box"><span><Eye size={17}/> CLUE TO FIND THE QR CODE</span><p>“{game.stage.clue}”</p></div>;
         })()}
         <div className="mission-clue-actions"><button className="btn btn-blue" onClick={()=>{sound.play('click');setHuntPanel('checkpoint');}}>{game.stage.checkpointVerified?'Open code clue':'Found the spot? Scan QR'} <ArrowRight size={16}/></button></div>
        </div>}
        {huntPanel==='checkpoint'&&(!game.stage.checkpointVerified?<div key={'checkpoint-'+game.stage.id} className="checkpoint-area checkpoint-view-enter">
         <div className="checkpoint-title"><ScanLine/><div><h3>SCAN THE HIDDEN QR.</h3>
          <p>{game.stage.staffOnly?'This stage needs an organizer to verify your arrival.':"Scan the QR code at the spot to unlock the next clue and code box."}</p></div></div>
         {!game.stage.staffOnly&&<>
          <div className="scan-actions">
           <button className="btn btn-blue" onClick={()=>{sound.play('open');setScanning(true);}}><ScanLine size={20}/> Scan QR with camera</button>
           {scanned&&<button className="btn btn-yellow checkpoint-pop-in" disabled={working||!qrStageMatch} onClick={()=>void verify(scanned,'qr')}>
            <Check size={17}/> Verify scanned QR</button>}
          </div>
          {scanned&&!qrStageMatch&&<p className="error-note">This QR belongs to another stage. Follow your current clue to find the right spot.</p>}
          <div className="or-divider">OR USE THE BACKUP CODE</div>
          <form onSubmit={e=>{e.preventDefault();void verify(codeInput,'backup');}} className={'code-row'+(shakeTarget==='code'?' input-shake':'')}>
           <input value={codeInput} onChange={e=>setCodeInput(e.target.value)} placeholder="4-character backup code (e.g. K7#Q)" maxLength={20} aria-label="Checkpoint backup code"/>
           <button className="btn btn-blue" disabled={working||!codeInput.trim()}>Verify <ArrowRight size={17}/></button>
          </form>
         </>}
         <p className="help-text"><HelpCircle size={17}/> Can&apos;t scan? Ask checkpoint staff or enter the backup code.</p>
        </div>:<div key={'challenge-'+game.stage.id} className="challenge-panel checkpoint-unlock-enter">
         {(()=>{
          const isSecretStage=game.stage.title.toLowerCase().includes('secret alphabet')||(game.stage.position===4&&/alphabet|glyph|rune|script|secret/i.test(game.stage.title));
          const glyph=parseElderglyph(game.stage.question)||(isSecretStage?parseElderglyph('[ELDERGLYPH:STAFF PARKING NUMBER 184]'):null);
          return <>
           <div className="challenge-unlocked"><CheckCircle2 size={15}/> {glyph?'QR VERIFIED · DECODE THE SCRIPT':'QR VERIFIED · FIND THE SECRET CODE'}</div>
           {glyph ? <ElderglyphBoard tokens={glyph.tokens}/> : <div className="after-qr-clue">
            <span className="eyebrow">CLUE TO FIND THE CODE</span>
            <h3 className="after-qr-text">{game.stage.question}</h3>
           </div>}
          </>;
         })()}
         <form onSubmit={e=>{e.preventDefault();void solve();}} className={'answer-row'+(shakeTarget==='answer'?' input-shake':'')}>
          <input value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="Enter the secret code…" aria-label="Secret code" maxLength={150} required/>
          <button className="btn btn-yellow" disabled={working||game.paused}>Submit code <ArrowRight size={19}/></button>
         </form>
        </div>)}
       </div>}
       </>}
      </div>
      <button className="text-link logout-link" onClick={()=>void logout()}><LogOut size={15}/> Switch team / leave device</button>
     </div>
    </div>}
   </div>
  </section>}

  {view==='leaderboard'&&<section className="hunt-rankings">
   <div className="rank-frame rank-frame-v2">
    <div className="rank-hero">
     <div>
      <p className="hunt-label"><span className="live-dot live-dot-dark" aria-hidden="true"/> LIVE STANDINGS</p>
      <h1>THE<br/><em>LEADER<br/>BOARD.</em></h1>
     </div>
     <div className="rank-trophy-scene"><LeaderboardArtwork/></div>
    </div>

    {ranks.length>0 && <div className="rank-summary-bar" aria-label="Leaderboard summary">
     <div className="rank-stat-chip">
      <strong>{ranks.length}</strong>
      <span>{ranks.length===1?'Team':'Teams'}</span>
     </div>
     <div className="rank-stat-chip">
      <strong>{finishedTeams}</strong>
      <span>Finished</span>
     </div>
     {myRankRow && <div className="rank-stat-chip rank-stat-self">
      <strong>#{myRankRow.rank}</strong>
      <span>Your Rank</span>
     </div>}
    </div>}

    {ranks.length===0 ? <div className="rank-card">
     <div className="hunt-rank-empty">
      <Trophy size={28} aria-hidden/>
      <h2>THE DECK IS STILL SHUFFLING.</h2>
      <p>No teams to rank yet. Be the first to make your mark!</p>
      <button className="hunt-button hunt-yellow" onClick={joinHunt}>{game && !newCode ? 'CONTINUE MY HUNT' : 'JOIN THE HUNT'} <ArrowRight size={17} aria-hidden/></button>
     </div>
    </div> : <>
     <div className="rank-podium-strip" data-count={podiumOrder.length} aria-label="Top leaders">
      {podiumOrder.map(row=>{
       const isMe=!!game?.team.name&&row.name===game.team.name;
       const pct=row.total?Math.min(100,Math.round((row.stages/row.total)*100)):0;
       return <article key={row.rank} className={'podium-card podium-place-'+row.rank+(isMe?' podium-self':'')}>
        <div className="podium-top">
         <span className="podium-medal">
          {row.rank===1?<><Crown size={13} aria-hidden/> #1</>:'#'+row.rank}
         </span>
         {isMe&&<span className="rank-you-pill">YOU</span>}
        </div>
        <strong className="podium-name" title={row.name}>{row.name}</strong>
        <div className="podium-bar" role="progressbar" aria-valuenow={row.stages} aria-valuemin={0} aria-valuemax={row.total} aria-label={`${row.stages} of ${row.total} stages completed`}>
         <span style={{width:pct+'%'}}/>
        </div>
        <div className="podium-foot">
         <span className="podium-count">{row.stages}/{row.total}</span>
         <span className={'podium-status'+(row.finished?' is-finished':'')}>
          {row.elapsedSeconds!==null?duration(row.elapsedSeconds):row.finished?'Finished':'In play'}
         </span>
        </div>
       </article>;
      })}
     </div>

     {restRanks.length>0 ? <div className="rank-card rank-board-card">
      <div className="rank-list-head" aria-hidden="true">
       <span>RANK</span><span>TEAM</span><span>CARDS</span><span>STATUS</span>
      </div>
      <div key={currentRankPage} className="rank-list checkpoint-view-enter" role="list" aria-label="Standings from rank 4 onwards">
       {restRanks.slice(currentRankPage*rankPageSize,currentRankPage*rankPageSize+rankPageSize).map(row=>{
        const isMe=!!game?.team.name&&row.name===game.team.name;
        const pct=row.total?Math.min(100,Math.round((row.stages/row.total)*100)):0;
        return <div key={row.rank} role="listitem" className={'rank-row-item'+(isMe?' rank-row-self':'')}>
         <span className="hunt-rank-badge">{pads(row.rank)}</span>
         <span className="rank-name-wrap" title={row.name}><b>{row.name}</b>{isMe&&<em className="rank-you-pill">YOU</em>}</span>
         <div className="rank-progress-cell">
          <div className="rank-mini-bar" aria-hidden="true"><span style={{width:pct+'%'}}/></div>
          <small>{row.stages}/{row.total}</small>
         </div>
         <div className="rank-status-cell">
          {row.elapsedSeconds!==null?<span className="rank-finish-pill">{duration(row.elapsedSeconds)}</span>:row.finished?<span className="rank-finish-pill">Finished</span>:<span className="rank-play-pill">In play</span>}
         </div>
        </div>;
       })}
      </div>
      {rankPages>1 && <div className="rank-pagination">
       <button aria-label="Previous rankings page" disabled={currentRankPage===0} onClick={() => { sound.play('click'); setRankPage(currentRankPage-1); }}><ChevronLeft size={19} aria-hidden/></button>
       <span aria-live="polite">{currentRankPage+1} / {rankPages}</span>
       <button aria-label="Next rankings page" disabled={currentRankPage===rankPages-1} onClick={() => { sound.play('click'); setRankPage(currentRankPage+1); }}><ChevronRight size={19} aria-hidden/></button>
      </div>}
     </div> : <div className="rank-podium-note">
      {ranks.length===1?'1 team is on the board — more crews appear below as they join.':'All '+ranks.length+' teams are on the podium — more crews appear below as they join.'}
     </div>}
    </>}

    <p className="rank-footnote"><span className="live-dot live-dot-dark" aria-hidden="true"/> Live standings · updates every 15 seconds</p>
   </div>
  </section>}
  {view!=='home'&&helpPhone&&<div className="player-support"><HelpCircle size={17} aria-hidden/><span>Need help or lost your code? <a href={'tel:'+helpPhone.replace(/[^+0-9]/g,'')}>Call {helpPhone}</a></span></div>}
  </main>
  <HuntTabs view={targetView} joined={!!game && !newCode} navigate={setView}/>
  {((view!=='home'&&loading)||working||savingCard)&&!celebration&&<JokerLoader label={loading&&!working&&!savingCard?'DEALING THE DECK…':loadingLabel}/>}
  {serverError&&<div role="alert" className="global-error">Backend connection needed: {serverError} <button onClick={()=>void refresh()}>Retry</button></div>}
  {notice&&<div className="toast" role="status"><span>{notice}</span><button onClick={()=>{sound.play('click');setNotice('');}} aria-label="Dismiss"><X size={16}/></button></div>}
  {overlay && <HuntDialog key={overlay} overlay={overlay} count={publicStageCount}
   collected={game?.completed ?? []} active={game?.stage?.position}
   theme={theme} musicOn={musicOn} sfxOn={sfxOn}
   onTheme={setTheme} onMusic={setMusic} onSfx={setSfx}
   close={() => setOverlay(null)} onJoin={() => { setOverlay(null); joinHunt(); }}/>}
  {celebration&&<CelebrationOverlay key={'card-'+celebration.position} item={celebration} onDone={dismissCelebration}/>}
  {scanning&&<QrScanner onScan={onScan} onClose={()=>{sound.play('close');setScanning(false);}}/>}
 </div>;
}
function sessionStorageSafe(key:string){
 if(typeof window==='undefined')return '';
 try{return window.sessionStorage.getItem(key)||'';}catch{return '';}
}
function sessionStorageSetSafe(key:string,value:string){
 if(typeof window==='undefined')return;
 try{window.sessionStorage.setItem(key,value);}catch{}
}
function sessionStorageRemoveSafe(key:string){
 if(typeof window==='undefined')return;
 try{window.sessionStorage.removeItem(key);}catch{}
}
