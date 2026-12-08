'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Maximize2, Minimize2, Moon, QrCode, Sun } from 'lucide-react';
import { CourtArtwork, HuntMark, JokerArtwork } from '@/components/HuntArtwork';
import { JokerOrbit, type HuntTheme } from '@/components/HuntIntro';
import { DEFAULT_HUNT_OPEN_AT, HUNT_OPEN_LABEL } from '@/lib/launch';
import { sound } from '@/lib/sound';

const pads = (n: number) => String(n).padStart(2, '0');
function formatCountdown(sec: number) {
 const t = Math.max(0, Math.floor(sec));
 return `${pads(Math.floor(t / 3600))}:${pads(Math.floor(t / 60) % 60)}:${pads(t % 60)}`;
}

export default function AdminPromoDisplay() {
 const [theme, setThemeState] = useState<HuntTheme>('dark');
 const [flipped, setFlipped] = useState(false);
 const [qrUrl, setQrUrl] = useState('');
 const [siteHost, setSiteHost] = useState('jokers-hunt.vercel.app');
 const [stageCount, setStageCount] = useState(5);
 const [huntOpenAt, setHuntOpenAt] = useState(DEFAULT_HUNT_OPEN_AT);
 const [clockOffset, setClockOffset] = useState(0);
 const [clock, setClock] = useState(() => Date.now());
 const [isFullscreen, setIsFullscreen] = useState(false);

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
  try { localStorage.setItem('jh-theme', next); } catch {}
 };

 useEffect(() => {
  const origin = window.location.origin;
  setSiteHost(origin.replace(/^https?:\/\//, ''));
  let active = true;
  import('qrcode')
   .then(QRCode => QRCode.toDataURL(origin, {
    width: 720,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: { dark: '#131d2a', light: '#ffffff' }
   }))
   .then(url => { if (active) setQrUrl(url); })
   .catch(() => {});
  return () => { active = false; };
 }, []);

 useEffect(() => {
  fetch('/api/config', { cache: 'no-store' })
   .then(r => r.json())
   .then(d => {
    if (typeof d.totalStages === 'number' && d.totalStages > 0) setStageCount(d.totalStages);
    if (typeof d.huntOpenAt === 'string') setHuntOpenAt(d.huntOpenAt);
    if (typeof d.serverNow === 'string') {
     const parsed = Date.parse(d.serverNow);
     if (!Number.isNaN(parsed)) setClockOffset(parsed - Date.now());
    }
   })
   .catch(() => {});
 }, []);

 const huntOpenAtMs = useMemo(() => {
  const t = Date.parse(huntOpenAt);
  return Number.isNaN(t) ? 0 : t;
 }, [huntOpenAt]);
 const effectiveNow = clock + clockOffset;
 const huntOpen = effectiveNow >= huntOpenAtMs;
 const secondsUntilOpen = Math.max(0, Math.ceil((huntOpenAtMs - effectiveNow) / 1000));

 useEffect(() => {
  if (huntOpen) return;
  const timer = setInterval(() => setClock(Date.now()), 1000);
  return () => clearInterval(timer);
 }, [huntOpen]);

 useEffect(() => {
  const onChange = () => setIsFullscreen(!!document.fullscreenElement);
  document.addEventListener('fullscreenchange', onChange);
  return () => document.removeEventListener('fullscreenchange', onChange);
 }, []);

 const toggleFullscreen = async () => {
  try {
   if (document.fullscreenElement) await document.exitFullscreen();
   else await document.documentElement.requestFullscreen();
  } catch {}
 };

 return (
  <div className="hunt-app hunt-app-home promo-display-app" data-theme={theme}>
   <header className="hunt-header promo-display-header">
    <div className="hunt-header-inner">
     <div className="hunt-brand">
      <HuntMark /><span>JOKER&apos;S <b>HUNT</b></span>
     </div>
     <div className="promo-display-controls">
      <button type="button" className="hunt-organizer" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
       {theme === 'dark' ? <><Sun size={15} aria-hidden /><span>Light</span></> : <><Moon size={15} aria-hidden /><span>Dark</span></>}
      </button>
      <button type="button" className="hunt-organizer" onClick={() => void toggleFullscreen()} aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}>
       {isFullscreen ? <><Minimize2 size={15} aria-hidden /><span>Exit full</span></> : <><Maximize2 size={15} aria-hidden /><span>Fullscreen</span></>}
      </button>
      <Link className="hunt-organizer" href="/admin">
       <ArrowLeft size={15} aria-hidden /><span>Admin</span>
      </Link>
     </div>
    </div>
   </header>

   <main className="hunt-main hunt-main-home promo-display-main">
    <section className="hunt-story hunt-grid promo-display-story">
     <div className="story-frame promo-display-frame">
      <div className="story-heading story-stagger-1">
       <div className="story-eyebrow">
        <span className="live-dot" aria-hidden="true" />
        {huntOpen ? `LIVE CAMPUS HUNT · ${stageCount} CARDS` : `REGISTRATION OPEN · HUNT STARTS ${HUNT_OPEN_LABEL}`}
       </div>
       <h1>THE<br />{' '}<em>JOKER&apos;S</em><br />{' '}HUNT<span>.</span></h1>
      </div>

      <div className="story-deal story-stagger-2">
       <div className="story-deck">
        <JokerOrbit className="deck-orbit" />
        <span className="deck-spark deck-spark-top" aria-hidden>✦</span>
        <span className="deck-spark deck-spark-bottom" aria-hidden>✧</span>
        <div className="deck-side deck-left" aria-hidden><CourtArtwork rank="Q" suit="♠" /></div>
        <div className="deck-side deck-right" aria-hidden><CourtArtwork rank="K" suit="♦" /></div>
        <div className="joker-levitate">
         <button
          className="joker-flip"
          type="button"
          aria-label="Flip the Joker card"
          aria-pressed={flipped}
          onClick={() => { sound.play('flip'); setFlipped(!flipped); }}
         >
          <span className="joker-flip-inner">
           <span className="joker-flip-face joker-flip-front" aria-hidden={flipped}><JokerArtwork /></span>
           <span className="joker-flip-face joker-flip-back" aria-hidden={!flipped}>
            <span className="back-star" aria-hidden>✦</span><strong>EVERY CARD<br />HOLDS A CLUE.</strong><small>TAP TO TURN BACK</small>
           </span>
          </span>
         </button>
        </div>
       </div>
      </div>

      <div className="promo-qr-dock story-stagger-3">
       <div className="promo-qr-card">
        <div className="promo-qr-box" aria-label={`QR code to open ${siteHost}`}>
         {qrUrl ? (
          <img src={qrUrl} alt={`Scan to open ${siteHost}`} className="promo-qr-img" />
         ) : (
          <div className="promo-qr-placeholder"><QrCode size={42} /></div>
         )}
        </div>
        <div className="promo-qr-copy">
         <span className="promo-qr-kicker"><QrCode size={14} aria-hidden /> {huntOpen ? 'SCAN TO PLAY' : 'SCAN TO REGISTER'}</span>
         <h2>JOIN THE HUNT.</h2>
         <p className="promo-qr-url">{siteHost}</p>
         <div className={'promo-qr-status' + (huntOpen ? ' is-live' : '')}>
          {huntOpen ? (
           <><span>●</span> HUNT IS LIVE NOW</>
          ) : (
           <><span>●</span> STARTS IN <strong>{formatCountdown(secondsUntilOpen)}</strong></>
          )}
         </div>
        </div>
       </div>
      </div>
     </div>
    </section>
   </main>
  </div>
 );
}
