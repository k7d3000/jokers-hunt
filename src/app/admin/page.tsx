'use client';

import { useState,useEffect,useCallback } from 'react';
import {
 ArrowLeft,ArrowRight,ChevronDown,ChevronUp,Copy,Download,Edit3,Eye,
 Lock,LogOut,Moon,Pause,Play,Plus,Printer,QrCode,RefreshCw,Save,ShieldCheck,
 Sparkles,Sun,Trash2,Users,X,Check,Trophy,RotateCw
} from 'lucide-react';
import CheckpointPoster from '@/components/CheckpointPoster';
import DeleteTeamDialog from '@/components/DeleteTeamDialog';
import OrganizerFields from '@/components/OrganizerFields';
import { HuntMark } from '@/components/HuntArtwork';
import { JokerLoader, type HuntTheme } from '@/components/HuntIntro';
import { DEFAULT_HUNT_OPEN_AT, HUNT_OPEN_LABEL } from '@/lib/launch';

type Stage={
 id:string;position:number;title:string;suit:'♠'|'♥'|'♦'|'♣'|'★';
 locationLabel:string;clue:string;hint:string;question:string;answer:string;
 qrToken:string;backupCode:string;staffOnly:boolean;enabled:boolean
};
type Team={
 id:string;name:string;leaderName:string;captainPhone:string|null;memberNames:string[];size:number;startedAt:string|null;finishedAt:string|null;
 completed:number;checkpointVerified:string[];currentStageId:string|null
};
const blank:Omit<Stage,'id'|'qrToken'|'backupCode'>={
 title:'',suit:'♠',position:1,locationLabel:'',
 clue:'',hint:'',question:'',answer:'',staffOnly:false,enabled:true
};
async function req(url:string,options?:RequestInit){
 const r=await fetch(url,{cache:'no-store',...options});
 const d=await r.json().catch(()=>({error:'Unexpected server response.'}));
 if(!r.ok)throw new Error(d.error||'Request failed.');
 return d;
}
async function post(url:string,payload:unknown,method='POST'){
 return req(url,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
}
export default function AdminPage(){
 const [authorized,setAuthorized]=useState(false),[loading,setLoading]=useState(true),
 [stages,setStages]=useState<Stage[]>([]),[teams,setTeams]=useState<Team[]>([]),
 [paused,setPaused]=useState(false),[tab,setTab]=useState<'stages'|'teams'|'print'>('stages'),
 [editing,setEditing]=useState<Partial<Stage>|null>(null),[notice,setNotice]=useState(''),
 [busy,setBusy]=useState(false),[selectedTeam,setSelectedTeam]=useState(''),
 [selectedStage,setSelectedStage]=useState(''),[reason,setReason]=useState(''),
 [qrStage,setQrStage]=useState(''),[copies,setCopies]=useState(3),
 [qrData,setQrData]=useState(''),[printing,setPrinting]=useState(false);
 const [search,setSearch]=useState(''),[helpPhone,setHelpPhone]=useState(''),[deleteTeam,setDeleteTeam]=useState<Team|null>(null),[recoveryCode,setRecoveryCode]=useState('');
 const [theme,setThemeState]=useState<HuntTheme>('dark');
 const [adminClock,setAdminClock]=useState(()=>Date.now());
 const huntOpenAtMs=Date.parse(DEFAULT_HUNT_OPEN_AT);
 const huntOpen=Number.isNaN(huntOpenAtMs)||adminClock>=huntOpenAtMs;
 const secsToOpen=huntOpen?0:Math.max(0,Math.ceil((huntOpenAtMs-adminClock)/1000));
 const openCountdown=`${String(Math.floor(secsToOpen/3600)).padStart(2,'0')}:${String(Math.floor(secsToOpen/60)%60).padStart(2,'0')}:${String(secsToOpen%60).padStart(2,'0')}`;
 useEffect(()=>{
  if(huntOpen)return;
  const t=setInterval(()=>setAdminClock(Date.now()),1000);
  return()=>clearInterval(t);
 },[huntOpen]);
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
 const refresh=useCallback(async()=>{
  try{
   const [ss,ts]=await Promise.all([req('/api/admin/stages'),req('/api/admin/teams')]);
   setStages(ss.stages);setTeams(ts.teams);setPaused(!!ts.paused);setHelpPhone(ts.helpPhone||'');
   setAuthorized(true);
  }catch(e){setNotice((e as Error).message);}
  finally{setLoading(false);}
 },[]);
 useEffect(()=>{
  req('/api/admin/session').then(()=>void refresh())
  .catch(()=>setLoading(false));
 },[refresh]);
 useEffect(()=>{setSelectedStage(teams.find(t=>t.id===selectedTeam)?.currentStageId||'');},[teams,selectedTeam]);
 useEffect(()=>{
  const after=()=>setPrinting(false);window.addEventListener('afterprint',after);
  return()=>window.removeEventListener('afterprint',after);
 },[]);
 useEffect(()=>{
  if(!qrStage){setQrData('');return;}
  const stage=stages.find(s=>s.id===qrStage);
  if(!stage)return;
  const site=(process.env.NEXT_PUBLIC_SITE_URL||window.location.origin).replace(/\/$/,'');
  const url=`${site}/?stage=${stage.id}&checkpoint=${encodeURIComponent(stage.qrToken)}`;
  let ignore=false;
  import('qrcode').then(QRCode=>QRCode.toDataURL(url,{width:600,margin:2,
   color:{dark:'#15202A',light:'#FFFFFF'}})).then(data=>{if(!ignore)setQrData(data);})
  .catch(()=>setNotice('Could not generate this QR.'));return()=>{ignore=true;};
 },[qrStage,stages]);
 async function login(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();const fields=new FormData(e.currentTarget);setBusy(true);setNotice('');
  try{await post('/api/admin/session',{email:String(fields.get('email')),password:String(fields.get('password'))});await refresh();}
  catch(e){setNotice((e as Error).message);}
  finally{setBusy(false);}
 }
 async function logout(){
  try{await req('/api/admin/session',{method:'DELETE'});setAuthorized(false);}
  catch(e){setNotice((e as Error).message);}
 }
 async function saveStage(){
  if(!editing)return;
  setBusy(true);setNotice('');
  try{
   const isNew=!editing.id;
   const d=await post('/api/admin/stages',{action:isNew?'create':'update',
    id:editing.id,stage:editing});
   setStages(d.stages);setEditing(null);setNotice('Stage saved. The deck has been updated.');
  }catch(e){setNotice((e as Error).message);}
  finally{setBusy(false);}
 }
 async function stageAction(action:'delete'|'rotateQr'|'rotateBackup',id:string){
  if(action==='delete'&&!confirm('Permanently delete this stage? Stages with team progress cannot be deleted.'))return;
  if(action!=='delete'&&!confirm('This will invalidate existing printed copies of that code. Continue?'))return;
  try{
   const d=await post('/api/admin/stages',{action,id});setStages(d.stages);
   setNotice(action==='delete'?'Stage deleted.':'Code rotated. Reprint the checkpoint signs.');
  }catch(e){setNotice((e as Error).message);}
 }
 async function move(id:string,direction:number){
  const ordered=[...stages].sort((a,b)=>a.position-b.position);
  const i=ordered.findIndex(s=>s.id===id),j=i+direction;
  if(i<0||j<0||j>=ordered.length)return;
  [ordered[i],ordered[j]]=[ordered[j],ordered[i]];
  try{const d=await post('/api/admin/stages',{action:'reorder',ids:ordered.map(s=>s.id)});
   setStages(d.stages);}
  catch(e){setNotice((e as Error).message);}
 }
 async function teamAction(action:'staffVerify'|'unblock'|'pause'|'resume'){
  setBusy(true);setNotice('');
  try{
   if(action==='unblock'&&!confirm('Bypass the puzzle for this team? This action is logged and should only be used for recovery.'))return;
   await post('/api/admin/teams',{action,teamId:selectedTeam,stageId:selectedStage,reason});
   await refresh();setNotice(action==='staffVerify'?'Checkpoint verified. Player devices update within 10 seconds.':
    action==='unblock'?'Stage skipped. Player devices update within 10 seconds.':'Game status updated.');
  }catch(e){setNotice((e as Error).message);}
  finally{setBusy(false);}
 }
 function chooseTeam(id:string){
  setSelectedTeam(id);setSelectedStage(teams.find(t=>t.id===id)?.currentStageId||'');setRecoveryCode('');setReason('');
 }
 async function resetAccess(){
  if(!confirm('Have you verified the team leader in person or by phone? This replaces the old code and signs out all their devices.'))return;
  setBusy(true);setNotice('');setRecoveryCode('');
  try{const data=await post('/api/admin/teams',{action:'resetAccess',teamId:selectedTeam,reason});setRecoveryCode(data.accessCode);setNotice('New code ready. Share it privately with the verified team leader.');}
  catch(e){setNotice((e as Error).message);}finally{setBusy(false);}
 }
 async function saveHelpPhone(){
  setBusy(true);setNotice('');
  try{await post('/api/admin/settings',{helpPhone});setNotice('Help number saved. Players will see it when they next open the hunt.');}
  catch(e){setNotice((e as Error).message);}finally{setBusy(false);}
 }
 async function deleteAllTeams(){
  if(teams.length===0)return;
  if(!confirm(`Permanently delete ALL ${teams.length} registered team${teams.length===1?'':'s'}, their progress, and device sessions? Your stages and printed QR codes will NOT be touched.`))return;
  setBusy(true);setNotice('');
  try{
   const res=await post('/api/admin/teams',{action:'deleteAllTeams',confirmName:'DELETE ALL',reason:'Organizer cleared all teams before event'});
   chooseTeam('');await refresh();
   setNotice(`Deleted ${res.deleted??teams.length} team${(res.deleted??teams.length)===1?'':'s'}. The leaderboard is now clean!`);
  }catch(e){setNotice((e as Error).message);}finally{setBusy(false);}
 }
 const chosen=stages.find(s=>s.id===qrStage);
 if(loading)return <JokerLoader label="SHUFFLING THE DECK…"/>;
 if(!authorized)return <div className="admin-login-screen" data-theme={theme}>
  <div className="admin-login-art">
   <div className="admin-login-bar">
    <a href="/" className="back-home"><ArrowLeft size={17}/> Back to the hunt</a>
    <button type="button" className="admin-theme-btn" onClick={toggleTheme} aria-label={theme==='dark'?'Switch to light mode':'Switch to dark mode'}>
     {theme==='dark'?<><Sun size={16} aria-hidden/><span>Light</span></>:<><Moon size={16} aria-hidden/><span>Dark</span></>}
    </button>
   </div>
   <span className="admin-giant" aria-hidden>♠︎</span><HuntMark/>
   <h1>BEHIND THE<br/>CURTAIN<span>.</span></h1>
   <p>Organizer access only. The Joker trusts you with the deck.</p>
  </div>
  <div className="admin-login-form">
   <div className="admin-form-card"><p className="hunt-label">ORGANIZER PORTAL</p>
    <h2>WELCOME, DEALER.</h2><p>Sign in with your organizer account.</p>
    <form onSubmit={login} className="hunt-form">
     <OrganizerFields/>
     <button className="hunt-button hunt-blue" disabled={busy}>{busy?'SIGNING IN…':'OPEN THE DASHBOARD'} <ArrowRight size={18} aria-hidden/></button>
    </form>
    {notice&&<p className="hunt-error" role="alert">{notice}</p>}
   </div>
  </div>
 </div>;
 return <div className="admin-shell" data-theme={theme}>
  <header className="admin-header"><a href="/" className="admin-brand"><HuntMark/><span>JOKER&apos;S <b>HUNT</b></span><small>CONTROL ROOM</small></a>
   <div className="admin-nav">
    <a className="preview-open-link" href="/admin/preview"><Eye size={16}/><span>Player preview</span></a>
    <a className="promo-open-link" href="/admin/display" target="_blank" rel="noopener noreferrer"><QrCode size={16}/><span>Join QR screen</span></a>
    <a className="screen-open-link" href="/admin/screen" target="_blank" rel="noopener noreferrer"><Trophy size={16}/><span>Live screen</span></a>
    <button type="button" className="admin-theme-btn" onClick={toggleTheme} aria-label={theme==='dark'?'Switch to light mode':'Switch to dark mode'}>
     {theme==='dark'?<><Sun size={16} aria-hidden/><span>Light</span></>:<><Moon size={16} aria-hidden/><span>Dark</span></>}
    </button>
    <button onClick={()=>void refresh()} aria-label="Refresh dashboard"><RefreshCw size={17} aria-hidden/><span>Refresh</span></button>
    <button onClick={()=>void logout()} aria-label="Log out"><LogOut size={17} aria-hidden/><span>Log out</span></button></div></header>
  <div className="admin-wrap">
   <div className="admin-top"><div><span className="eyebrow dark-kicker">GUVOICES × GERMAN FESTIVAL</span>
    <h1>THE DEALER&apos;S <em>DESK.</em></h1>
    <p>Build the hunt. Protect the players. Keep the Joker on his toes.</p></div>
    <button className={`status-button ${paused?'paused':''}`} onClick={()=>void teamAction(paused?'resume':'pause')}>
     {paused?<Play size={18}/>:<Pause size={18}/>} {paused?'RESUME GAME':'PAUSE GAME'}</button></div>
   <div className="admin-metrics">
    <div className="metric-card metric-blue"><span>ACTIVE STAGES</span><b>{stages.filter(s=>s.enabled).length}</b><small>in the deck</small></div>
    <div className="metric-card metric-yellow"><span>REGISTERED TEAMS</span><b>{teams.length}</b><small>ready to play</small></div>
    <div className="metric-card metric-pink"><span>FINISHED TEAMS</span><b>{teams.filter(t=>t.finishedAt).length}</b><small>Joker defeated</small></div>
    <div className={`metric-card ${paused?'metric-paused':huntOpen?'metric-live':'metric-yellow'}`}><span>GAME STATUS</span><b className="status-text">{paused?'PAUSED':huntOpen?'LIVE':'REG. ONLY'}</b><small>{paused?'organizer controlled':huntOpen?'organizer controlled':`auto-opens ${HUNT_OPEN_LABEL} · ${openCountdown}`}</small></div>
   </div>
   <div className="admin-tabs">
    <button className={tab==='stages'?'selected':''} aria-pressed={tab==='stages'} onClick={()=>setTab('stages')}><Edit3 size={17} aria-hidden/> Stage editor</button>
    <button className={tab==='teams'?'selected':''} aria-pressed={tab==='teams'} onClick={()=>setTab('teams')}><Users size={17} aria-hidden/> Teams & recovery</button>
    <button className={tab==='print'?'selected':''} aria-pressed={tab==='print'} onClick={()=>setTab('print')}><Printer size={17} aria-hidden/> Print checkpoints</button>
   </div>
   {notice&&<div className="admin-notice"><span>{notice}</span><button onClick={()=>setNotice('')}><X size={16}/></button></div>}
   {tab==='stages'&&<div className="admin-body">
    <div className="admin-section-heading"><div><h2>YOUR MYSTERY DECK</h2><p>Set each stage&apos;s Before-QR clue (to find the hidden QR) and After-QR clue + secret code.</p></div>
     <button className="btn btn-blue" onClick={()=>setEditing({...blank,position:stages.length+1})}><Plus size={17}/> New stage</button></div>
    {stages.slice().sort((a,b)=>a.position-b.position).map((s,i)=><div className="stage-admin-row" key={s.id}>
     <div className="stage-admin-suit">{s.suit}</div>
     <div className="stage-admin-info"><b>{String(s.position).padStart(2,'0')} / {s.title}</b>
      <span>Admin location (hidden from players): {s.locationLabel}</span>
      <div className="stage-admin-clues">
       <div><em>Before QR:</em> {s.clue}</div>
       <div><em>After QR:</em> {s.question}</div>
      </div>
      <div className="stage-admin-pills">
       <span className={'admin-pill '+(s.staffOnly?'pill-staff':'pill-qr')}>{s.staffOnly?'STAFF VERIFIED':'QR + BACKUP'}</span>
       <span className={'admin-pill '+(s.enabled?'pill-live':'pill-off')}>{s.enabled?'ENABLED':'DISABLED'}</span>
      </div></div>
     <div className="admin-row-controls">
      <button title="Move earlier" disabled={i===0} onClick={()=>void move(s.id,-1)}><ChevronUp size={18}/></button>
      <button title="Move later" disabled={i===stages.length-1} onClick={()=>void move(s.id,1)}><ChevronDown size={18}/></button>
      <button title="Edit" onClick={()=>setEditing({...s})}><Edit3 size={18}/></button>
      <button title="Delete" onClick={()=>void stageAction('delete',s.id)}><Trash2 size={18}/></button>
     </div>
    </div>)}
    {stages.length===0&&<p>No stages exist yet. Add one or run the sample seed script.</p>}
    <p className="admin-warning">Changing stage order or disabling stages during a live hunt can change active teams&apos; progression. Review changes with staff first.</p>
   </div>}
   {tab==='teams'&&<div className="admin-body">
    <div className="admin-section-heading"><div><h2>TEAM COMMAND CENTER</h2><p>Leader details are private to organizers. Staff interventions are audited.</p></div>
     <div className="admin-heading-actions">
      <a className="btn btn-blue" href="/api/admin/export"><Download size={18}/> Export leaderboard CSV</a>
      <button type="button" className="btn danger-button" disabled={busy||teams.length===0} onClick={()=>void deleteAllTeams()}><Trash2 size={17}/> Delete all teams ({teams.length})</button>
     </div></div>
    <div className="staff-panel support-settings"><h3>PLAYER HELP NUMBER</h3><p>Players can call this number for help, including lost rejoin codes. Only publish a number you want players to see.</p>
     <form className="staff-form" onSubmit={e=>{e.preventDefault();void saveHelpPhone();}}><label>CONTACT NUMBER<input type="tel" value={helpPhone} maxLength={30} onChange={e=>setHelpPhone(e.target.value)} placeholder="e.g. +968 1234 5678"/></label><button className="btn btn-blue" disabled={busy}><Save size={17}/> Save number</button></form>
    </div>
    <label className="team-search">FIND A TEAM<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search team or leader name"/></label>
    <div className="team-grid">
     {teams.filter(t=>(t.name+' '+t.leaderName).toLowerCase().includes(search.toLowerCase())).map(t=><div className="team-contact-card" key={t.id}><button type="button" aria-pressed={selectedTeam===t.id} className={`team-admin-card ${selectedTeam===t.id?'selected':''}`} key={t.id}
      onClick={()=>chooseTeam(t.id)}>
      <div><b>{t.name}</b><span>{t.finishedAt?'FINISHED':`${t.completed} cards`}</span></div>
      <small>Captain: {t.leaderName} · {(t.memberNames||[t.leaderName]).length} / {t.size} joined</small>
      <small>Roster: {(t.memberNames||[t.leaderName]).join(', ')}</small>
     </button>
      <div className="captain-contact">{t.captainPhone?<a href={'tel:'+t.captainPhone.replace(/[^+0-9]/g,'')}>Call captain: {t.captainPhone}</a>:<span>No captain number recorded for this older team.</span>}</div>
     </div>)}
     {teams.length===0&&<p>No teams registered yet.</p>}
     {teams.length>0&&!teams.some(t=>(t.name+' '+t.leaderName).toLowerCase().includes(search.toLowerCase()))&&<p>No matching teams.</p>}
    </div>
    <div className="staff-panel">
     <span className="eyebrow dark-kicker"><ShieldCheck size={17}/> EMERGENCY RECOVERY / STAFF ASSISTANCE</span>
     <h3>HELP A TEAM</h3>
     <p>Use when a QR is lost, damaged, or deliberately requires staff verification. Only the current stage can be verified. Puzzle solving remains mandatory unless you explicitly perform a manual unblock.</p>
     <div className="staff-form">
      <label>TEAM <select value={selectedTeam} onChange={e=>chooseTeam(e.target.value)}>
       <option value="">Choose team</option>{teams.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
      </select></label>
      <label>STAGE <select value={selectedStage} onChange={e=>setSelectedStage(e.target.value)}>
       <option value="">No current stage</option>{stages.filter(s=>s.id===teams.find(t=>t.id===selectedTeam)?.currentStageId).map(s=><option key={s.id} value={s.id}>{s.position}: {s.title}</option>)}
      </select></label>
      <label className="wide-field">REASON FOR INTERVENTION <input value={reason} onChange={e=>setReason(e.target.value)} maxLength={400} placeholder="At least 8 characters, e.g. checkpoint QR missing"/></label>
     </div>
     <div className="staff-reason-choices"><span>Quick reason:</span><button type="button" onClick={()=>setReason('Checkpoint QR code missing or damaged')}>QR missing / damaged</button><button type="button" onClick={()=>setReason('Puzzle could not be completed due to a technical issue')}>Puzzle technical issue</button></div>
     <p className="staff-readiness" role="status">{!selectedTeam?'Choose a team to assist.':!teams.find(t=>t.id===selectedTeam)?.startedAt?'This team must press Begin the hunt first.':paused?'Resume the hunt before assisting a team.':!selectedStage?'This team has no remaining stage.':reason.trim().length<8?'Choose a quick reason or enter at least 8 characters to enable the actions.':'Ready: verify the checkpoint to unlock its puzzle, or skip the entire stage.'}</p>
     <div className="staff-actions">
      <button disabled={!selectedTeam||!selectedStage||reason.trim().length<8||busy||paused||!teams.find(t=>t.id===selectedTeam)?.startedAt} className="btn btn-blue" onClick={()=>void teamAction('staffVerify')}><Check size={18}/> Verify checkpoint only</button>
      <button disabled={!selectedTeam||!selectedStage||reason.trim().length<8||busy||paused||!teams.find(t=>t.id===selectedTeam)?.startedAt} className="btn btn-outline" onClick={()=>void teamAction('unblock')}><ShieldCheck size={18}/> Skip stage (checkpoint + puzzle)</button>
     </div>
     <div className="team-recovery-actions"><button className="btn btn-outline" disabled={!selectedTeam||busy||reason.trim().length<8} onClick={()=>void resetAccess()}><Lock size={17}/> Replace lost rejoin code</button>
      <button className="btn danger-button" disabled={!selectedTeam||busy} onClick={()=>setDeleteTeam(teams.find(t=>t.id===selectedTeam)||null)}><Trash2 size={17}/> Delete selected team</button></div>
     {recoveryCode&&<div className="recovery-code" role="status"><b>{recoveryCode}</b><p>Share privately with the verified leader. Old codes and device sessions no longer work.</p><button className="btn btn-outline" onClick={()=>setRecoveryCode('')}>Hide code</button></div>}
     <small>Warning: manual unblock overrides the normal challenge and leaves an audit record. Use sparingly for fairness.</small>
    </div>
   </div>}
   {tab==='print'&&<div className="admin-body">
    <div className="admin-section-heading"><div><h2>CHECKPOINT PRINT STUDIO</h2><p>Print multiple identical copies. Place them in different spots at the same checkpoint.</p></div></div>
    <div className="print-controls">
     <label>STAGE <select value={qrStage} onChange={e=>setQrStage(e.target.value)}>
      <option value="">Select checkpoint</option>{stages.filter(s=>s.enabled).map(s=><option key={s.id} value={s.id}>{s.position}: {s.title}</option>)}
     </select></label>
     <label>NUMBER OF COPIES <select value={copies} onChange={e=>setCopies(Number(e.target.value))}>
      {[1,2,3,4,5,6,8,10].map(n=><option key={n}>{n}</option>)}</select></label>
    </div>
    {chosen&&<div className="print-studio">
     <div className="print-settings"><div><h3>{chosen.title}</h3><p>{chosen.locationLabel}</p>
      <p>Backup code: <strong className="backup-code">{chosen.backupCode}</strong></p>
      <button className="plain-action" onClick={()=>void navigator.clipboard?.writeText(chosen.backupCode)}><Copy size={15}/> Copy backup code</button></div>
      <div className="rotation-actions">
       <button className="btn btn-outline" onClick={()=>void stageAction('rotateQr',chosen.id)}><RotateCw size={16}/> Rotate QR</button>
       <button className="btn btn-outline" onClick={()=>void stageAction('rotateBackup',chosen.id)}><RotateCw size={16}/> Rotate backup</button>
      </div></div>
     <p className="admin-warning">Rotating a code invalidates ALL older printed copies of that code. Reprint after any rotation.</p>
     {qrData?<CheckpointPoster stage={chosen} qr={qrData}/>:<p>Preparing checkpoint poster…</p>}
     <button className="btn btn-blue" disabled={!qrData} onClick={()=>{
      setPrinting(true);setTimeout(()=>window.print(),250);
     }}><Printer size={19}/> Print {copies} identical {copies===1?'copy':'copies'}</button>
    </div>}
   </div>}
  </div>
  {deleteTeam&&<DeleteTeamDialog team={deleteTeam} close={()=>setDeleteTeam(null)} deleted={()=>{setDeleteTeam(null);chooseTeam('');void refresh();setNotice('Team deleted. Other teams and stages are unchanged.');}}/>}
  {editing&&<div className="modal-shade admin-modal-layer" role="dialog" aria-modal="true" aria-label="Edit stage">
   <div className="modal-card admin-edit-modal">
    <div className="edit-modal-header"><div><span className="eyebrow dark-kicker">BEHIND THE CARDS</span>
     <h2>{editing.id?'EDIT MYSTERY STAGE':'CREATE A MYSTERY STAGE'}</h2></div>
     <button className="icon-btn" onClick={()=>setEditing(null)} aria-label="Close"><X size={22}/></button></div>
    <form onSubmit={e=>{e.preventDefault();void saveStage();}} className="edit-form">
     <div className="edit-grid">
      <label>STAGE TITLE <input required placeholder="e.g. The Hidden Courtyard" value={editing.title||''} onChange={e=>setEditing({...editing,title:e.target.value})}/></label>
      <label>PLAYING-CARD SUIT <select value={editing.suit} onChange={e=>setEditing({...editing,suit:e.target.value as Stage['suit']})}>
       {['♠','♥','♦','♣','★'].map(s=><option key={s} value={s}>{s}</option>)}</select></label>
      <label>ORDER <input type="number" min="1" max="500" value={editing.position} onChange={e=>setEditing({...editing,position:Number(e.target.value)})}/></label>
      <label>ORGANIZER LOCATION (HIDDEN) <input required placeholder="e.g. Behind Library Pillar 4" value={editing.locationLabel||''} onChange={e=>setEditing({...editing,locationLabel:e.target.value})}/>
       <small>Admin &amp; poster reference only — players never see this.</small></label>
     </div>

     <div className="admin-phase-box admin-phase-before">
      <span className="admin-phase-tag">STEP 1 · BEFORE QR SCAN</span>
      <label>CLUE TO FIND THE QR CODE
       <textarea required rows={3} placeholder="Write the riddle or clue that leads players to the hidden QR spot (without giving away the exact location)…" value={editing.clue||''} onChange={e=>setEditing({...editing,clue:e.target.value})}/>
       <small>Shown to players first so they can track down this stage&apos;s QR code.</small>
      </label>
     </div>

     <div className="admin-phase-box admin-phase-after">
      <span className="admin-phase-tag">STEP 2 · AFTER QR SCAN</span>
      <label>CLUE TO FIND THE SECRET CODE
       <textarea required rows={3} placeholder="Write the clue or challenge unlocked AFTER scanning the QR so players can find the secret code…" value={editing.question||''} onChange={e=>setEditing({...editing,question:e.target.value})}/>
       <small>Locked on the server until the team scans the QR code (or uses the backup code).</small>
      </label>
      <label>SECRET CODE / ANSWER <input required={!editing.id} placeholder="e.g. 4829 or JOKER" value={editing.answer||''} onChange={e=>setEditing({...editing,answer:e.target.value})}/>
       <small>The code teams enter after scanning the QR to collect this card. Ignores casing and extra spaces.</small></label>
     </div>

     <div className="admin-checks">
      <label><input type="checkbox" checked={editing.enabled??true} onChange={e=>setEditing({...editing,enabled:e.target.checked})}/> Stage enabled</label>
      <label><input type="checkbox" checked={editing.staffOnly??false} onChange={e=>setEditing({...editing,staffOnly:e.target.checked})}/> Staff verification required</label>
     </div>
     <button className="btn btn-blue full" disabled={busy}><Save size={18}/> {busy?'Saving…':'Save stage'}</button>
    </form>
   </div>
  </div>}
  {printing&&chosen&&qrData&&<div className="print-only-sheet">
   {Array.from({length:copies},(_,i)=><div className="printed-checkpoint" key={i}><CheckpointPoster stage={chosen} qr={qrData}/></div>)}
   <button className="print-hide-close" onClick={()=>setPrinting(false)}>Close print sheet</button>
  </div>}
 </div>;
}
