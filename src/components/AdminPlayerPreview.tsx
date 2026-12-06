'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
 ArrowLeft, ArrowRight, CheckCircle2, ChevronLeft, Clock3, Download, Eye, FastForward,
 HelpCircle, Monitor, Moon, RefreshCw, RotateCcw, ScanLine, Smartphone, Sun
} from 'lucide-react';
import { CollectionCard, JokerArtwork, PlayingCardArtwork } from './HuntArtwork';
import { JokerLoader, JokerOrbit, suits, type HuntTheme } from './HuntIntro';
import { ElderglyphBoard, parseElderglyph } from './ElderglyphRunes';
import { sound } from '@/lib/sound';
import { downloadVictoryCard } from '@/lib/victory-card';

type AdminStage = {
 id: string;
 position: number;
 title: string;
 suit: string;
 locationLabel: string;
 clue: string;
 hint: string;
 question: string;
 answer: string;
 backupCode: string;
 staffOnly: boolean;
 enabled: boolean;
};

type Celebration = {
 position: number;
 title: string;
 suit: string;
 isFinal: boolean;
 leaving?: boolean;
};

const pads = (n: number) => String(n).padStart(2, '0');
function duration(sec: number) {
 const t = Math.max(0, Math.floor(sec));
 return `${pads(Math.floor(t / 3600))}:${pads(Math.floor(t / 60) % 60)}:${pads(t % 60)}`;
}

const confettiSuits = ['♠', '♥', '♦', '♣', '✦'];
function PreviewConfetti() {
 return (
  <div className="confetti-field victory-confetti" aria-hidden="true">
   {Array.from({ length: 40 }, (_, i) => {
    const isSuit = i % 4 === 0;
    const drift = ((i % 5) - 2) * 22;
    return (
     <i
      key={i}
      className={isSuit ? 'confetti-suit' : 'confetti-ribbon'}
      style={
       {
        '--x': `${(i * 31 + 5) % 96}%`,
        '--delay': `${-((i * 17) % 38) / 10}s`,
        '--fall': `${3.6 + (i % 5) * 0.55}s`,
        '--rotate': `${(i * 67) % 360}deg`,
        '--drift': `${drift}px`
       } as React.CSSProperties
      }
     >
      {isSuit ? confettiSuits[i % confettiSuits.length] : ''}
     </i>
    );
   })}
  </div>
 );
}

export default function AdminPlayerPreview() {
 const [stages, setStages] = useState<AdminStage[]>([]);
 const [loading, setLoading] = useState(true);
 const [error, setError] = useState('');
 const [theme, setThemeState] = useState<HuntTheme>('dark');
 const [viewport, setViewport] = useState<'phone' | 'full'>('phone');

 // Simulated player state (zero database writes!)
 // stepIndex: -1 = Start screen, 0..stages.length-1 = active stage, stages.length = Victory screen
 const [stepIndex, setStepIndex] = useState(-1);
 const [qrVerified, setQrVerified] = useState(false);
 const [huntPanel, setHuntPanel] = useState<'clue' | 'checkpoint'>('clue');
 const [codeInput, setCodeInput] = useState('');
 const [answerInput, setAnswerInput] = useState('');
 const [shakeTarget, setShakeTarget] = useState<'code' | 'answer' | null>(null);
 const [notice, setNotice] = useState('');
 const [victoryFlipped, setVictoryFlipped] = useState(false);
 const [savingCard, setSavingCard] = useState(false);
 const [startedAt, setStartedAt] = useState<number>(() => Date.now());
 const [clock, setClock] = useState<number>(() => Date.now());
 const [justCollected, setJustCollected] = useState<number | null>(null);
 const [celebration, setCelebration] = useState<Celebration | null>(null);

 const celTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
 const celExitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
 const collectedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
 const shakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

 useEffect(() => {
  try {
   const saved = localStorage.getItem('jh-theme');
   if (saved === 'light' || saved === 'dark') setThemeState(saved);
  } catch {}
 }, []);
 useEffect(() => {
  document.documentElement.dataset.theme = theme;
 }, [theme]);
 const toggleTheme = () => {
  const next: HuntTheme = theme === 'dark' ? 'light' : 'dark';
  setThemeState(next);
  try {
   localStorage.setItem('jh-theme', next);
  } catch {}
 };

 const loadStages = useCallback(async () => {
  setLoading(true);
  setError('');
  try {
   const res = await fetch('/api/admin/stages', { cache: 'no-store' });
   if (res.status === 401 || res.status === 403) {
    window.location.href = '/admin';
    return;
   }
   const data = await res.json();
   if (!res.ok) throw new Error(data.error || 'Could not load stages.');
   const enabled = ((data.stages || []) as AdminStage[])
    .filter(s => s.enabled)
    .sort((a, b) => a.position - b.position);
   setStages(enabled);
  } catch (e) {
   setError((e as Error).message);
  } finally {
   setLoading(false);
  }
 }, []);

 useEffect(() => {
  void loadStages();
 }, [loadStages]);

 useEffect(() => {
  if (stepIndex < 0 || stepIndex >= stages.length) return;
  const t = setInterval(() => setClock(Date.now()), 1000);
  return () => clearInterval(t);
 }, [stepIndex, stages.length]);

 useEffect(
  () => () => {
   if (celTimer.current) clearTimeout(celTimer.current);
   if (celExitTimer.current) clearTimeout(celExitTimer.current);
   if (collectedTimer.current) clearTimeout(collectedTimer.current);
   if (shakeTimer.current) clearTimeout(shakeTimer.current);
  },
  []
 );

 function dismissCelebration() {
  if (celTimer.current) {
   clearTimeout(celTimer.current);
   celTimer.current = null;
  }
  if (celExitTimer.current) return;
  setCelebration(curr => (curr ? { ...curr, leaving: true } : null));
  celExitTimer.current = setTimeout(() => {
   setCelebration(null);
   celExitTimer.current = null;
  }, 240);
 }

 function triggerCelebration(next: Celebration) {
  if (celTimer.current) clearTimeout(celTimer.current);
  if (celExitTimer.current) {
   clearTimeout(celExitTimer.current);
   celExitTimer.current = null;
  }
  setCelebration({ ...next, leaving: false });
  celTimer.current = setTimeout(() => {
   celTimer.current = null;
   dismissCelebration();
  }, 3200);
 }

 function triggerShake(target: 'code' | 'answer') {
  if (shakeTimer.current) clearTimeout(shakeTimer.current);
  setShakeTarget(null);
  requestAnimationFrame(() => {
   setShakeTarget(target);
   shakeTimer.current = setTimeout(() => {
    setShakeTarget(null);
    shakeTimer.current = null;
   }, 440);
  });
 }

 function jumpTo(nextStep: number, verified = false) {
  setStepIndex(nextStep);
  setQrVerified(verified);
  setHuntPanel(verified ? 'checkpoint' : 'clue');
  setCodeInput('');
  setAnswerInput('');
  setNotice('');
  setVictoryFlipped(false);
  if (nextStep === 0 && stepIndex < 0) {
   const now = Date.now();
   setStartedAt(now);
   setClock(now);
  }
 }

 const total = stages.length;
 const currentStage = stepIndex >= 0 && stepIndex < total ? stages[stepIndex] : null;
 const completedCount = stepIndex < 0 ? 0 : Math.min(stepIndex, total);
 const complete = total > 0 && stepIndex >= total;
 const fill = total ? Math.round((completedCount / total) * 100) : 0;
 const elapsed = stepIndex >= 0 ? duration((clock - startedAt) / 1000) : '00:00:00';

 function passQrScan() {
  if (!currentStage) return;
  sound.play('verify');
  setQrVerified(true);
  setHuntPanel('checkpoint');
  setCodeInput('');
  setNotice('QR verified! Follow the new clue to find the secret code.');
 }

 function passCurrentStage() {
  if (!currentStage) return;
  const isFinal = stepIndex + 1 >= total;
  sound.play(isFinal ? 'victory' : 'success');
  setAnswerInput('');
  setNotice('Another card collected. (Admin preview — no database changes)');
  if (collectedTimer.current) clearTimeout(collectedTimer.current);
  setJustCollected(stepIndex + 1);
  collectedTimer.current = setTimeout(() => {
   setJustCollected(null);
   collectedTimer.current = null;
  }, 2600);
  triggerCelebration({
   position: stepIndex + 1,
   title: currentStage.title,
   suit: currentStage.suit,
   isFinal
  });
  setStepIndex(stepIndex + 1);
  setQrVerified(false);
  setHuntPanel('clue');
 }

 function handleQuickAction() {
  if (total === 0) return;
  if (stepIndex < 0) {
   sound.play('verify');
   jumpTo(0, false);
   return;
  }
  if (complete) {
   sound.play('click');
   jumpTo(-1, false);
   return;
  }
  if (!qrVerified) {
   passQrScan();
  } else {
   passCurrentStage();
  }
 }

 function handlePrevStep() {
  if (stepIndex < 0) return;
  sound.play('click');
  if (currentStage && qrVerified) {
   setQrVerified(false);
   setHuntPanel('clue');
   setNotice('');
   return;
  }
  jumpTo(stepIndex - 1, false);
 }

 function handleVerifyCodeSubmit(e: React.FormEvent) {
  e.preventDefault();
  if (!currentStage) return;
  const entered = codeInput.trim().toUpperCase();
  const expected = currentStage.backupCode.trim().toUpperCase();
  if (entered === expected || entered === 'JOKER-ADMIN') {
   passQrScan();
  } else {
   sound.play('error');
   setNotice(`Not this checkpoint — real backup code is ${currentStage.backupCode} (or click Pass QR above).`);
   triggerShake('code');
  }
 }

 function handleSolveSubmit(e: React.FormEvent) {
  e.preventDefault();
  if (!currentStage) return;
  const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toUpperCase();
  if (norm(answerInput) === norm(currentStage.answer) || norm(answerInput) === 'JOKER-ADMIN') {
   passCurrentStage();
  } else {
   sound.play('error');
   setNotice(`Wrong code — real answer is "${currentStage.answer}" (or click Pass Stage above).`);
   triggerShake('answer');
  }
 }

 async function testVictoryDownload() {
  setSavingCard(true);
  try {
   await downloadVictoryCard({
    teamName: 'Preview Crew',
    members: ['Organizer Preview', 'Tester 2', 'Tester 3'],
    elapsedLabel: elapsed,
    rankLabel: '#1',
    totalCards: total
   });
   sound.play('copy');
   setNotice('Sample victory card saved!');
  } catch (e) {
   setNotice((e as Error).message || 'Could not save victory card.');
  } finally {
   setSavingCard(false);
  }
 }

 if (loading) return <JokerLoader label="LOADING PLAYER PREVIEW…" />;

 const quickLabel =
  stepIndex < 0
   ? 'Begin Hunt'
   : complete
     ? 'Restart Preview'
     : !qrVerified
       ? 'Pass QR Scan'
       : stepIndex + 1 >= total
         ? 'Pass Final Stage'
         : 'Pass Stage';

 return (
  <div className="admin-preview-shell" data-theme={theme}>
   <header className="admin-preview-bar">
    <div className="admin-preview-bar-left">
     <a href="/admin" className="admin-preview-back">
      <ArrowLeft size={16} aria-hidden />
      <span>Control room</span>
     </a>
     <span className="admin-preview-badge">
      <Eye size={14} aria-hidden />
      <span>PLAYER PREVIEW · NO DATA SAVED</span>
     </span>
    </div>

    <div className="admin-preview-controls">
     <label className="admin-preview-jump">
      <span className="sr-only">Jump to stage</span>
      <select
       value={stepIndex}
       onChange={e => {
        sound.play('click');
        jumpTo(Number(e.target.value), false);
       }}
       disabled={total === 0}
      >
       <option value={-1}>Start Screen</option>
       {stages.map((s, idx) => (
        <option key={s.id} value={idx}>
         Stage {pads(idx + 1)} · {s.title}
        </option>
       ))}
       <option value={total}>Victory Screen</option>
      </select>
     </label>

     <button
      type="button"
      className="admin-preview-btn"
      onClick={handlePrevStep}
      disabled={stepIndex < 0}
      title="Previous step"
     >
      <ChevronLeft size={16} aria-hidden />
      <span>Prev</span>
     </button>

     <button
      type="button"
      className="admin-preview-btn admin-preview-pass"
      onClick={handleQuickAction}
      disabled={total === 0}
     >
      {complete ? <RotateCcw size={15} aria-hidden /> : <FastForward size={15} aria-hidden />}
      <span>{quickLabel}</span>
     </button>

     <button
      type="button"
      className="admin-preview-btn"
      onClick={() => setViewport(v => (v === 'phone' ? 'full' : 'phone'))}
      title={viewport === 'phone' ? 'Switch to full width' : 'Switch to phone preview'}
     >
      {viewport === 'phone' ? <Monitor size={15} aria-hidden /> : <Smartphone size={15} aria-hidden />}
      <span>{viewport === 'phone' ? 'Full' : 'Phone'}</span>
     </button>

     <button
      type="button"
      className="admin-preview-btn"
      onClick={toggleTheme}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
     >
      {theme === 'dark' ? <Sun size={15} aria-hidden /> : <Moon size={15} aria-hidden />}
      <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
     </button>

     <button type="button" className="admin-preview-btn" onClick={() => void loadStages()} title="Reload stages">
      <RefreshCw size={15} aria-hidden />
     </button>
    </div>
   </header>

   {currentStage && (
    <div className="admin-preview-cheat-strip">
     <span>
      <strong>Admin Ref:</strong> {currentStage.locationLabel}
     </span>
     <span>
      <strong>Backup:</strong> <code>{currentStage.backupCode}</code>
     </span>
     <span>
      <strong>Answer:</strong> <code>{currentStage.answer}</code>
     </span>
    </div>
   )}

   {error && (
    <div className="admin-preview-error" role="alert">
     {error}
    </div>
   )}

   <div className={'admin-preview-canvas ' + (viewport === 'phone' ? 'is-phone' : 'is-full')}>
    <div className={'admin-preview-device ' + (viewport === 'phone' ? 'is-phone' : 'is-full')}>
     <div className="hunt-app hunt-app-game admin-preview-app" data-theme={theme}>
      <main className="hunt-main hunt-main-game">
       <section className="game-page">
        <div className="layout-wide">
         {total === 0 ? (
          <div className="start-panel">
           <span className="eyebrow dark-kicker">NO ENABLED STAGES</span>
           <h2>ADD A STAGE FIRST</h2>
           <p>Create or enable at least one stage in the Control Room to preview the player view.</p>
           <a href="/admin" className="btn btn-yellow">
            Back to Control Room <ArrowRight size={18} />
           </a>
          </div>
         ) : complete ? (
          <div className="victory victory-reworked">
           <PreviewConfetti />
           <div className="victory-heading">
            <p>THE FINAL CARD IS YOURS</p>
            <h1>
             YOU OUTSMARTED
             <br />
             <em>THE JOKER.</em>
            </h1>
           </div>
           <div className="victory-joker-stage">
            <JokerOrbit className="victory-joker-orbit" />
            <div className="victory-joker-levitate">
             <button
              className="victory-joker"
              type="button"
              aria-label="Flip your winning Joker card"
              aria-pressed={victoryFlipped}
              onClick={() => {
               sound.play('flip');
               setVictoryFlipped(v => !v);
              }}
             >
              <span className="victory-joker-inner">
               <span className="victory-joker-front">
                <JokerArtwork />
               </span>
               <span className="victory-joker-back">
                <b>
                 HUNT
                 <br />
                 COMPLETE.
                </b>
                <strong>Preview Crew</strong>
                <span className="victory-back-crew">Organizer Preview · Tester 2 · Tester 3</span>
                <small>THE JOKER CONCEDES.</small>
               </span>
              </span>
             </button>
            </div>
           </div>
           <p className="victory-flip-prompt">Tap the Joker to turn your final card.</p>
           <div className="victory-summary-card">
            <div className="victory-team-block">
             <span className="victory-mini-label">WINNING TEAM</span>
             <strong className="victory-team-title">Preview Crew</strong>
            </div>
            <div className="victory-crew">
             <span className="victory-member-pill">★ Organizer Preview</span>
             <span className="victory-member-pill">✦ Tester 2</span>
             <span className="victory-member-pill">✦ Tester 3</span>
            </div>
            <div className="victory-result">
             <div>
              <span>YOU FINISHED IN</span>
              <strong>{elapsed}</strong>
             </div>
             <div>
              <span>CURRENT PLACE</span>
              <strong>#1</strong>
             </div>
            </div>
           </div>
           <div className="victory-menu">
            <button className="btn btn-yellow" disabled={savingCard} onClick={() => void testVictoryDownload()}>
             <Download size={17} /> {savingCard ? 'Saving…' : 'Save victory card'}
            </button>
            <button className="btn btn-outline" onClick={() => jumpTo(-1, false)}>
             <RotateCcw size={16} /> Restart preview
            </button>
           </div>
          </div>
         ) : (
          <div className="dashboard">
           <div className="dashboard-header">
            <div>
             <span className="eyebrow">WELCOME TO THE GAME,</span>
             <h1>
              Preview Crew<span> ✦</span>
             </h1>
            </div>
            <button
             className="hunt-refresh"
             onClick={() => {
              sound.play('click');
              void loadStages();
             }}
             aria-label="Reload preview stages"
            >
             <RefreshCw size={18} />
            </button>
            <div className="game-timer">
             <Clock3 size={18} />
             <div>
              <small>YOUR HUNT TIME</small>
              <strong>{elapsed}</strong>
             </div>
            </div>
           </div>

           <div className="dashboard-grid">
            <div className="dashboard-main">
             <div className="collection-panel">
              <div className="collection-header">
               <div>
                <span className="eyebrow dark-kicker">YOUR COLLECTION</span>
                <h2>THE {total}-CARD CHALLENGE</h2>
               </div>
               <span className="completion-count">
                {completedCount} / {total} COLLECTED
               </span>
              </div>
              <div className="progress-track">
               <div style={{ width: `${fill}%` }} />
              </div>
              <div className="cards-row">
               {stages.map((s, i) => {
                const done = i < completedCount;
                const active = i === stepIndex;
                const suit = (s.suit || suits[i % suits.length] || '★').replace(/\uFE0E/g, '');
                return (
                 <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                   sound.play('click');
                   jumpTo(i, false);
                  }}
                  title={`Jump to Stage ${i + 1}: ${s.title}`}
                  className={
                   'card-slot preview-card-slot-btn' + (justCollected === i + 1 ? ' card-slot-celebrate' : '')
                  }
                 >
                  <CollectionCard rank={i + 1} suit={suit} complete={done} active={active} />
                  <span>{done ? 'FOUND' : active ? 'IN PLAY' : 'LOCKED'}</span>
                 </button>
                );
               })}
              </div>
             </div>

             {stepIndex < 0 && (
              <div className="start-panel checkpoint-stage-enter">
               <span className="eyebrow dark-kicker">★ YOUR DECK IS READY</span>
               <h2>READY TO START THE CLOCK?</h2>
               <p>Start when your team is ready. Your timer begins then.</p>
               <button className="btn btn-yellow" onClick={() => jumpTo(0, false)}>
                Begin the hunt <ArrowRight size={19} />
               </button>
              </div>
             )}

             {currentStage && (
              <div
               key={currentStage.id}
               className={'stage-panel checkpoint-stage-enter hunt-panel-' + huntPanel}
              >
               <div className="stage-head">
                <div className="stage-number">{pads(stepIndex + 1)}</div>
                <div>
                 <span className="eyebrow">YOUR CURRENT MISSION</span>
                 <h2>{currentStage.title}</h2>
                </div>
                <div className="stage-suit" aria-hidden>
                 {currentStage.suit + '\uFE0E'}
                </div>
               </div>

               <div className="mission-tabs" role="group" aria-label="Current mission panel">
                <button
                 aria-pressed={huntPanel === 'clue'}
                 onClick={() => {
                  sound.play('click');
                  setHuntPanel('clue');
                 }}
                >
                 <Eye size={15} /> Find QR
                </button>
                <button
                 aria-pressed={huntPanel === 'checkpoint'}
                 onClick={() => {
                  sound.play('click');
                  setHuntPanel('checkpoint');
                 }}
                >
                 <ScanLine size={15} />
                 {qrVerified ? 'Enter code' : 'Scan QR'}
                </button>
               </div>

               {huntPanel === 'clue' && (
                <div key={'clue-' + currentStage.id} className="mission-clue checkpoint-view-enter">
                 {(() => {
                  const clueGlyph =
                   parseElderglyph(currentStage.clue) ||
                   (stepIndex + 1 === 5 ? parseElderglyph('[ELDERGLYPH:SECURITY OFFICE UNDER PLANT]') : null);
                  return clueGlyph ? (
                   <ElderglyphBoard tokens={clueGlyph.tokens} />
                  ) : (
                   <div className="clue-box">
                    <span>
                     <Eye size={17} /> CLUE TO FIND THE QR CODE
                    </span>
                    <p>“{currentStage.clue}”</p>
                   </div>
                  );
                 })()}
                 <div className="mission-clue-actions">
                  <button
                   className="btn btn-blue"
                   onClick={() => {
                    sound.play('click');
                    setHuntPanel('checkpoint');
                   }}
                  >
                   {qrVerified ? 'Open code clue' : 'Found the spot? Scan QR'} <ArrowRight size={16} />
                  </button>
                 </div>
                </div>
               )}

               {huntPanel === 'checkpoint' &&
                (!qrVerified ? (
                 <div key={'checkpoint-' + currentStage.id} className="checkpoint-area checkpoint-view-enter">
                  <div className="checkpoint-title">
                   <ScanLine />
                   <div>
                    <h3>SCAN THE HIDDEN QR.</h3>
                    <p>
                     {currentStage.staffOnly
                      ? 'This stage needs an organizer to verify your arrival.'
                      : 'Scan the QR code at the spot to unlock the next clue and code box.'}
                    </p>
                   </div>
                  </div>
                  {!currentStage.staffOnly && (
                   <>
                    <div className="scan-actions">
                     <button className="btn btn-blue" onClick={passQrScan}>
                      <ScanLine size={20} /> Simulate QR scan
                     </button>
                    </div>
                    <div className="or-divider">OR USE THE BACKUP CODE</div>
                    <form
                     onSubmit={handleVerifyCodeSubmit}
                     className={'code-row' + (shakeTarget === 'code' ? ' input-shake' : '')}
                    >
                     <input
                      value={codeInput}
                      onChange={e => setCodeInput(e.target.value)}
                      placeholder="4-character backup code (e.g. K7#Q)"
                      maxLength={20}
                      aria-label="Checkpoint backup code"
                     />
                     <button className="btn btn-blue" disabled={!codeInput.trim()}>
                      Verify <ArrowRight size={17} />
                     </button>
                    </form>
                   </>
                  )}
                  <p className="help-text">
                   <HelpCircle size={17} /> Can&apos;t scan? Ask checkpoint staff or enter the backup code.
                  </p>
                 </div>
                ) : (
                 <div key={'challenge-' + currentStage.id} className="challenge-panel checkpoint-unlock-enter">
                  {(() => {
                   const isSecretStage =
                    currentStage.title.toLowerCase().includes('secret alphabet') ||
                    (stepIndex + 1 === 4 && /alphabet|glyph|rune|script|secret/i.test(currentStage.title));
                   const glyph =
                    parseElderglyph(currentStage.question) ||
                    (isSecretStage ? parseElderglyph('[ELDERGLYPH:STAFF PARKING NUMBER 184]') : null);
                   return (
                    <>
                     <div className="challenge-unlocked">
                      <CheckCircle2 size={15} />{' '}
                      {glyph ? 'QR VERIFIED · DECODE THE SCRIPT' : 'QR VERIFIED · FIND THE SECRET CODE'}
                     </div>
                     {glyph ? (
                      <ElderglyphBoard tokens={glyph.tokens} />
                     ) : (
                      <div className="after-qr-clue">
                       <span className="eyebrow">CLUE TO FIND THE CODE</span>
                       <h3 className="after-qr-text">{currentStage.question}</h3>
                      </div>
                     )}
                    </>
                   );
                  })()}
                  <form
                   onSubmit={handleSolveSubmit}
                   className={'answer-row' + (shakeTarget === 'answer' ? ' input-shake' : '')}
                  >
                   <input
                    value={answerInput}
                    onChange={e => setAnswerInput(e.target.value)}
                    placeholder="Enter the secret code…"
                    aria-label="Secret code"
                    maxLength={150}
                    required
                   />
                   <button className="btn btn-yellow">
                    Submit code <ArrowRight size={19} />
                   </button>
                  </form>
                 </div>
                ))}
              </div>
             )}
            </div>
           </div>
          </div>
         )}
        </div>
       </section>
      </main>

      {notice && (
       <div className="toast" role="status">
        <span>{notice}</span>
        <button
         onClick={() => {
          sound.play('click');
          setNotice('');
         }}
         aria-label="Dismiss"
        >
         ×
        </button>
       </div>
      )}

      {celebration && (
       <div
        className={'hunt-celebration' + (celebration.leaving ? ' is-leaving' : '')}
        role="status"
        aria-live="polite"
        onClick={dismissCelebration}
       >
        <div className="celebration-card-panel" onClick={e => e.stopPropagation()}>
         <div className="celebration-card-flip">
          <div className="celebration-card-inner">
           <div className="celebration-card-face celebration-card-back">
            <PlayingCardArtwork rank={celebration.position} suit={celebration.suit.replace(/\uFE0E/g, '')} back />
           </div>
           <div className="celebration-card-face celebration-card-front">
            <PlayingCardArtwork rank={celebration.position} suit={celebration.suit.replace(/\uFE0E/g, '')} />
           </div>
          </div>
         </div>
         <div className="celebration-copy">
          <p className="celebration-kicker">
           {celebration.isFinal ? 'FINAL CARD CLAIMED' : 'CARD ' + pads(celebration.position) + ' COLLECTED'}
          </p>
          <h2>CORRECT ANSWER!</h2>
          <p className="celebration-sub">{celebration.title}</p>
         </div>
         <button type="button" className="hunt-button hunt-yellow celebration-continue" onClick={dismissCelebration}>
          {celebration.isFinal ? 'SEE VICTORY' : 'NEXT CLUE'} <ArrowRight size={16} aria-hidden />
         </button>
        </div>
       </div>
      )}
     </div>
    </div>
   </div>
  </div>
 );
}
