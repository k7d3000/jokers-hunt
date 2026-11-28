'use client';
import { useCallback,useEffect,useState } from 'react';
import { Maximize,Minimize,ArrowLeft,Trophy,RefreshCw,Crown,Moon,Sun } from 'lucide-react';
import { HuntMark,CourtArtwork,JokerArtwork,PlayingCardArtwork } from './HuntArtwork';
import { JokerLoader,suits,type HuntTheme } from './HuntIntro';

type Row={rank:number;name:string;stages:number;total:number;finished:boolean;elapsedSeconds:number|null};
const time=(seconds:number)=>{const s=Math.max(0,Math.floor(seconds));return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':');};

function ScreenPips({stages,total}:{stages:number;total:number}){
 const count=Math.min(Math.max(total,1),8);
 return <span className="screen-pips" aria-hidden="true">
  {Array.from({length:count},(_,i)=><i key={i} className={i<stages?'screen-pip-on':'screen-pip-off'}>{suits[i%suits.length]}</i>)}
 </span>;
}

export default function LiveLeaderboard(){
 const [rows,setRows]=useState<Row[]>([]),[ready,setReady]=useState(false),[locked,setLocked]=useState(false),[error,setError]=useState(''),[updated,setUpdated]=useState(''),[paused,setPaused]=useState(false),[page,setPage]=useState(0),[size]=useState(10),[full,setFull]=useState(false);
 const [theme,setThemeState]=useState<HuntTheme>('dark');
 useEffect(()=>{
  try{
   const saved=localStorage.getItem('jh-theme');
   if(saved==='light'||saved==='dark')setThemeState(saved);
  }catch{}
 },[]);
 useEffect(()=>{
  document.documentElement.dataset.theme=theme;
 },[theme]);
 const toggleTheme=()=>{
  const next:HuntTheme=theme==='dark'?'light':'dark';
  setThemeState(next);
  try{localStorage.setItem('jh-theme',next);}catch{}
 };
 const load=useCallback(async(signal?:AbortSignal)=>{
  try{const r=await fetch('/api/admin/leaderboard',{cache:'no-store',signal});
   if(r.status===401||r.status===403){setRows([]);setLocked(true);setReady(false);return;}
   if(!r.ok)throw Error('Live connection interrupted — retrying.');
   const d=await r.json();setRows(d.rows||[]);setPaused(!!d.paused);setUpdated(new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'}));setError('');setReady(true);setLocked(false);
  }catch(e){if((e as Error).name!=='AbortError')setError('Live connection interrupted — retrying.');}
 },[]);
 useEffect(()=>{const c=new AbortController();void load(c.signal);const i=setInterval(()=>void load(c.signal),5000);return()=>{c.abort();clearInterval(i);};},[load]);
 useEffect(()=>{const changed=()=>setFull(!!document.fullscreenElement);document.addEventListener('fullscreenchange',changed);return()=>document.removeEventListener('fullscreenchange',changed);},[]);
 const pages=Math.max(1,Math.ceil(rows.length/size)),current=Math.min(page,pages-1);
 useEffect(()=>{setPage(0);const t=setInterval(()=>setPage(p=>(p+1)%pages),12000);return()=>clearInterval(t);},[pages]);
 async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{setError('Fullscreen unavailable here. Open this page in a browser tab or use its fullscreen menu.');}}
 if(locked)return <div className="screen-gate" data-theme={theme}><HuntMark size={60}/><h1>Organizer sign-in required</h1><p>Sign in again to open the live display.</p><a className="btn btn-yellow" href="/admin">Organizer login</a></div>;
 const pageRows=rows.slice(current*size,(current+1)*size);
 const showPodium=current===0&&pageRows.length>0;
 const podiumOrder=showPodium?[pageRows[1],pageRows[0],pageRows[2]].filter((r):r is Row=>!!r):[];
 const listRows=showPodium?pageRows.slice(3):pageRows;
 const finishedCount=rows.filter(r=>r.finished).length;
 return <div className="live-screen live-screen-broadcast" data-theme={theme}>
  <header className="screen-header">
   <div className="screen-brand"><HuntMark size={44}/><span>THE JOKER&apos;S <b>HUNT</b></span></div>
   <div className="screen-controls">
    <a href="/admin" aria-label="Back to organizer dashboard"><ArrowLeft size={18}/><span>Control room</span></a>
    <button onClick={toggleTheme} aria-label={theme==='dark'?'Switch to light mode':'Switch to dark mode'}>{theme==='dark'?<Sun size={18}/>:<Moon size={18}/>}<span>{theme==='dark'?'Light':'Dark'}</span></button>
    <button onClick={()=>void load()} aria-label="Refresh standings"><RefreshCw size={18}/></button>
    <button onClick={()=>void fullscreen()}>{full?<Minimize size={18}/>:<Maximize size={18}/>}<span>{full?'Exit fullscreen':'Fullscreen'}</span></button>
   </div>
  </header>
  <section className="screen-title">
   <div>
    <p className={'screen-live'+(paused?' is-paused':'')}><i/>{paused?'HUNT PAUSED':'LIVE STANDINGS'}</p>
    <h1>WHO HOLDS<br/>THE <em>WINNING HAND?</em></h1>
   </div>
   <div className="venue-card-composition" aria-hidden="true">
    <span className="venue-card venue-queen"><CourtArtwork rank="Q" suit="♠"/></span>
    <span className="venue-card venue-ace"><PlayingCardArtwork rank={1} suit="♠"/></span>
    <span className="venue-card venue-joker"><JokerArtwork decorative/></span>
    <span className="venue-card venue-three"><PlayingCardArtwork rank={3} suit="♦"/></span>
    <span className="venue-card venue-king"><CourtArtwork rank="K" suit="♦"/></span>
    <span className="venue-star star-left">✦</span><span className="venue-star star-right">✧</span>
   </div>
  </section>
  <div className="screen-summary">
   <span className="screen-stat"><b>{ready?rows.length:'—'}</b><span>TEAMS IN THE HUNT</span></span>
   <span className="screen-stat"><b>{ready?finishedCount:'—'}</b><span>FINISHED TEAMS</span></span>
   <span className="screen-top-label">{current===0?'TOP 10':`PLACES ${current*size+1}–${(current+1)*size}`} <i>♠ ♦ ♣ ♥</i></span>
  </div>
  {!ready?<JokerLoader label={error||'CONNECTING TO LIVE STANDINGS…'}/>:rows.length===0?<div className="screen-empty"><Trophy size={56}/><h2>THE DECK IS WAITING.</h2><p>Registered teams will appear here automatically as soon as they join.</p></div>:<div className="screen-standings screen-standings-v2">
   {showPodium&&<div className="screen-podium-grid" aria-label="Top three leaders">
    {podiumOrder.map(r=><div key={r.name} className={'screen-podium-card screen-podium-rank-'+r.rank}>
     <div className="screen-podium-head">
      <span className="screen-podium-badge">{r.rank===1?<><Crown size={16} aria-hidden/> #1 LEADER</>:r.rank===2?'#2 RUNNER-UP':'#3 PODIUM'}</span>
      <span className={'screen-status-pill '+(r.finished?'is-finished':'is-playing')}>{r.elapsedSeconds!==null?time(r.elapsedSeconds):r.finished?'FINISHED':'IN PLAY'}</span>
     </div>
     <strong className="screen-podium-name" title={r.name}>{r.name}</strong>
     <div className="screen-podium-foot">
      <ScreenPips stages={r.stages} total={r.total}/>
      <div className="screen-podium-bar"><i style={{width:(r.total?r.stages/r.total*100:0)+'%'}}/></div>
      <span className="screen-podium-count">{r.stages} / {r.total} CARDS</span>
     </div>
    </div>)}
   </div>}
   {listRows.length>0?<div className="screen-board" role="table" aria-label="Live team standings">
    <div className="screen-table-heading" role="row"><span role="columnheader">RANK</span><span role="columnheader">TEAM</span><span role="columnheader">CARDS COLLECTED</span><span role="columnheader">STATUS / TIME</span></div>
    <div key={current} className="screen-rows screen-rows-v2">
     {listRows.map(r=><div role="row" key={r.name} className={'screen-row '+(r.rank===1?'screen-leading':'')+(r.rank<=3?' screen-podium-'+r.rank:'')}>
      <span role="cell" className="screen-rank">{String(r.rank).padStart(2,'0')}</span>
      <strong role="cell" title={r.name}>{r.name}{r.rank===1&&<Trophy size={20}/>}</strong>
      <div role="cell" className="screen-progress">
       <ScreenPips stages={r.stages} total={r.total}/>
       <div className="screen-track"><i style={{width:(r.total?r.stages/r.total*100:0)+'%'}}/></div>
       <span>{r.stages}/{r.total}</span>
      </div>
      <span role="cell" className="screen-time">
       <span className={'screen-status-pill '+(r.finished?'is-finished':'is-playing')}>{r.elapsedSeconds!==null?time(r.elapsedSeconds):r.finished?'FINISHED':'IN PLAY'}</span>
      </span>
     </div>)}
    </div>
   </div>:<div className="screen-more-note">✦ Waiting for more crews to climb onto the board…</div>}
  </div>}
  <footer className="screen-footer"><span>{error||(updated?'Updated '+updated:'Connecting…')}</span><div>{pages>1&&<><button onClick={()=>setPage(p=>(p-1+pages)%pages)} aria-label="Previous standings page">←</button><span>{current+1} / {pages} · rotates automatically</span><button onClick={()=>setPage(p=>(p+1)%pages)} aria-label="Next standings page">→</button></>}</div><span>♠ ♥ ♦ ♣</span></footer>
 </div>;
}
