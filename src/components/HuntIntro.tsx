
'use client';

import { useEffect, useRef, useState } from 'react';
import {
 ArrowRight, BookOpen, HelpCircle, Layers, LockKeyhole, Moon, Music,
 Settings, Sun, Trophy, UserPlus, Volume2, VolumeX, X
} from 'lucide-react';
import { sound } from '@/lib/sound';
import { HuntMark, JokerArtwork, CourtArtwork } from './HuntArtwork';

export type HuntView = 'home' | 'leaderboard' | 'register' | 'game';
export type HuntOverlay = 'rules' | 'cards' | 'settings';
export type HuntTheme = 'light' | 'dark';
export const suits = ['♠︎', '♥︎', '♦︎', '♣︎', '★︎'];

export function HuntHeader({ onStory, onSettings }: { onStory: () => void; onSettings: () => void }) {
 return <header className="hunt-header">
  <div className="hunt-header-inner">
   <button className="hunt-brand" onClick={onStory} aria-label="The Joker's Hunt, The story">
    <HuntMark/><span>JOKER&apos;S <b>HUNT</b></span>
   </button>
   <button className="hunt-organizer hunt-settings-btn" onClick={onSettings} aria-label="Open settings">
    <Settings size={16} aria-hidden/><span>Settings</span>
   </button>
  </div>
 </header>;
}

export function HuntTabs({ view, joined, navigate }: {
 view: HuntView; joined: boolean; navigate: (view: HuntView) => void;
}) {
 const playView = joined && view !== 'register' ? 'game' : 'register';
 const tabs = [
  { view: 'home', label: 'The story', icon: BookOpen },
  { view: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  { view: playView, label: playView === 'game' ? 'My hunt' : 'Join the hunt', icon: joined ? Layers : UserPlus }
 ] as const;
 return <nav className="hunt-tabs" aria-label="Main navigation">
  <div className="hunt-tabs-inner">
   {tabs.map(({ view: target, label, icon: Icon }) => <button key={target}
    aria-current={view === target || target === 'register' && view === 'game' ? 'page' : undefined}
    onClick={() => navigate(target)}><Icon size={22} aria-hidden/>{label}</button>)}
  </div>
 </nav>;
}

export function JokerOrbit({ className }: { className: string }) {
 return <div className={className} aria-hidden="true">
  <svg viewBox="0 0 240 240" className="joker-orbit-svg">
   <circle cx="120" cy="120" r="113" fill="none" stroke="currentColor" strokeWidth="2.25" strokeDasharray="11 9" strokeLinecap="round"/>
  </svg>
 </div>;
}

export function JokerLoader({ label = 'DEALING THE DECK…' }: { label?: string }) {
 return <div className="joker-loader" role="status" aria-live="polite" aria-label={label}>
  <div className="joker-loader-stage">
   <JokerOrbit className="joker-loader-orbit"/>
   <div className="joker-loader-card" aria-hidden="true">
    <div className="joker-loader-inner">
     <div className="joker-loader-face joker-loader-front"><JokerArtwork decorative/></div>
     <div className="joker-loader-face joker-loader-back">
      <span className="joker-loader-star">✦</span>
      <strong>JOKER&apos;S<br/>HUNT</strong>
     </div>
    </div>
   </div>
  </div>
  <p className="joker-loader-label">{label}</p>
 </div>;
}

export function HuntStory({ joined, count, showFlipHint = false, huntOpen = true, openLabel = '12:00 PM', onJoin, onOverlay }: {
 joined: boolean; count: number; showFlipHint?: boolean; huntOpen?: boolean; openLabel?: string; onJoin: () => void; onOverlay: (overlay: HuntOverlay) => void;
}) {
 const [flipped, setFlipped] = useState(false);
 return <section className="hunt-story hunt-grid">
  <div className="story-frame">
   <div className="story-heading story-stagger-1">
    <div className="story-eyebrow"><span className="live-dot" aria-hidden="true"/> {huntOpen ? `LIVE CAMPUS HUNT · ${count} CARDS` : `REGISTRATION OPEN · HUNT STARTS ${openLabel}`}</div>
    <h1>THE<br/>{' '}<em>JOKER&apos;S</em><br/>{' '}HUNT<span>.</span></h1>
   </div>
   <div className="story-deal story-stagger-2">
    <div className="story-deck">
     <JokerOrbit className="deck-orbit"/>
     <span className="deck-spark deck-spark-top" aria-hidden>✦</span>
     <span className="deck-spark deck-spark-bottom" aria-hidden>✧</span>
     <div className="deck-side deck-left" aria-hidden><CourtArtwork rank="Q" suit="♠"/></div>
     <div className="deck-side deck-right" aria-hidden><CourtArtwork rank="K" suit="♦"/></div>
     <div className="joker-levitate">
      <button className="joker-flip" type="button" aria-label="Flip the Joker card" aria-pressed={flipped}
       onClick={() => { sound.play('flip'); setFlipped(!flipped); }}>
       <span className="joker-flip-inner">
        <span className="joker-flip-face joker-flip-front" aria-hidden={flipped}><JokerArtwork/></span>
        <span className="joker-flip-face joker-flip-back" aria-hidden={!flipped}>
         <span className="back-star" aria-hidden>✦</span><strong>EVERY CARD<br/>HOLDS A CLUE.</strong><small>TAP TO TURN BACK</small>
        </span>
       </span>
      </button>
     </div>
     {showFlipHint && <span className="deck-flip-hint" aria-hidden="true">{flipped ? 'TAP TO TURN BACK' : 'TAP JOKER TO FLIP'}</span>}
    </div>
   </div>
   <div className="story-actions story-stagger-3">
    <button className="hunt-button hunt-yellow story-cta" onClick={() => { sound.play('click'); onJoin(); }}>{!huntOpen ? (joined ? 'OPEN TEAM LOBBY' : 'REGISTER YOUR TEAM') : (joined ? 'CONTINUE MY HUNT' : 'START THE HUNT')} <ArrowRight size={19} aria-hidden/></button>
    <div>
     <button className="hunt-button hunt-ghost" onClick={() => { sound.play('open'); onOverlay('rules'); }}><HelpCircle size={17} aria-hidden/> HOW TO PLAY</button>
     <button className="hunt-button hunt-ghost" onClick={() => { sound.play('open'); onOverlay('cards'); }}><Layers size={17} aria-hidden/> THE {count} CARDS</button>
    </div>
   </div>
  </div>
 </section>;
}

const rules = [
 ['♣︎', 'FORM YOUR CREW', 'Register your team and save your secret rejoin code.'],
 ['♠︎', 'FIND THE HIDDEN QR', 'Follow the clue to track down each hidden QR spot on campus.'],
 ['♦︎', 'SCAN & CRACK THE CODE', 'Scan the QR to unlock the next clue, find the secret code, and enter it.'],
 ['♥︎', 'COLLECT & CONQUER', 'Flip every mystery card to discover the final Joker secret.']
];

function PreviewCard({ suit, number, title, status }: { suit: string; number: string; title?: string; status?: string }) {
 const [turned, setTurned] = useState(false);
 return <button type="button" className="preview-card" aria-pressed={turned} aria-label={'Flip card ' + number}
  onClick={() => { sound.play('flip'); setTurned(!turned); }}>
  <span className="preview-card-inner">
   <span className="preview-face preview-front" aria-hidden={turned}>
    <span>{number}</span><strong>{suit}</strong><span>{number}</span>
   </span>
   <span className="preview-face preview-back" aria-hidden={!turned}>
    {title ? <Trophy size={21} aria-hidden/> : <LockKeyhole size={21} aria-hidden/>}
    <b>{title ? 'COLLECTED' : status ?? 'LOCKED ' + number}</b>
    <small>{title ?? (status ? 'Find your checkpoint' : 'Opens during the hunt')}</small>
   </span>
  </span>
 </button>;
}

export function HuntDialog({ overlay, count, collected, active, theme, musicOn, sfxOn, onTheme, onMusic, onSfx, close, onJoin }: {
 overlay: HuntOverlay; count: number;
 collected: { position: number; title: string; suit: string }[];
 active?: number;
 theme: HuntTheme; musicOn: boolean; sfxOn: boolean;
 onTheme: (t: HuntTheme) => void;
 onMusic: (on: boolean) => void;
 onSfx: (on: boolean) => void;
 close: () => void; onJoin: () => void;
}) {
 const dialog = useRef<HTMLDialogElement>(null);
 useEffect(() => {
  const node = dialog.current;
  if (!node) return;
  node.showModal();
  return () => node.close();
 }, []);

 function handleClose() {
  sound.play('close');
  close();
 }

 return <dialog ref={dialog} className={'hunt-dialog hunt-dialog-' + overlay} aria-labelledby="hunt-dialog-title"
  onCancel={event => { event.preventDefault(); handleClose(); }} onClick={event => { if (event.target === event.currentTarget) handleClose(); }}>
  <div className="hunt-dialog-content">
   <button type="button" className="hunt-dialog-close" onClick={handleClose} aria-label="Close dialog"><X size={22} aria-hidden/></button>
   {overlay === 'rules' && <>
    <p className="hunt-label">THE RULES OF THE GAME ✦</p>
    <h2 id="hunt-dialog-title">{count} CARDS.<br/>INFINITE SUSPENSE.</h2>
    <ol className="hunt-rules">
     {rules.map(([suit, title, description], index) => <li key={title} style={{ animationDelay: index * 50 + 'ms' }}>
      <span className="rule-number" aria-hidden>{String(index + 1).padStart(2, '0')}</span>
      <div><h3>{title}</h3><p>{description}</p></div>
      <span className="rule-suit" aria-hidden>{suit}</span>
     </li>)}
    </ol>
    <button className="hunt-button hunt-yellow" onClick={() => { sound.play('click'); onJoin(); }}>START THE HUNT <ArrowRight size={18} aria-hidden/></button>
   </>}
   {overlay === 'cards' && <>
    <p className="hunt-label">A HAND YOU WON&apos;T FORGET</p>
    <h2 id="hunt-dialog-title">YOUR DESTINY IS IN THE <em>CARDS.</em></h2>
    <p>{count} checkpoints. {count} collectible cards. One Joker who thinks you can&apos;t make it to the end. Tap a card to turn it.</p>
    <div className="hunt-card-previews">
     {Array.from({ length: count }, (_, index) => {
      const card = collected.find(item => item.position === index + 1);
      return <PreviewCard key={index} number={String(index + 1).padStart(2, '0')}
       suit={card?.suit ? card.suit + '\uFE0E' : suits[index % suits.length]}
       title={card?.title} status={active === index + 1 ? 'IN PLAY' : undefined}/>;
     })}
    </div>
    <button className="hunt-button hunt-yellow" onClick={() => { sound.play('click'); onJoin(); }}>DEAL ME IN <ArrowRight size={18} aria-hidden/></button>
   </>}
   {overlay === 'settings' && <>
    <p className="hunt-label">GAME PREFERENCES ✦</p>
    <h2 id="hunt-dialog-title">SETTINGS</h2>
    <div className="settings-list">
     <div className="settings-row">
      <div className="settings-info">
       <strong>Appearance</strong>
       <span>Switch between classic light and midnight dark mode.</span>
      </div>
      <div className="settings-segment" role="group" aria-label="Color mode">
       <button type="button" aria-pressed={theme === 'light'} onClick={() => { sound.play('click'); onTheme('light'); }}>
        <Sun size={15} aria-hidden/> Light
       </button>
       <button type="button" aria-pressed={theme === 'dark'} onClick={() => { sound.play('click'); onTheme('dark'); }}>
        <Moon size={15} aria-hidden/> Dark
       </button>
      </div>
     </div>
     <div className="settings-row">
      <div className="settings-info">
       <strong>Spy Mission Music</strong>
       <span>Looping 5/4 stealth heist soundtrack.</span>
      </div>
      <button type="button" role="switch" aria-checked={musicOn} className={'settings-toggle' + (musicOn ? ' is-on' : '')}
       onClick={() => { onMusic(!musicOn); sound.play('click'); }}>
       <Music size={15} aria-hidden/>
       <span>{musicOn ? 'ON' : 'OFF'}</span>
      </button>
     </div>
     <div className="settings-row">
      <div className="settings-info">
       <strong>Sound Effects</strong>
       <span>Subtle card flips, taps, unlocks &amp; victory chimes.</span>
      </div>
      <button type="button" role="switch" aria-checked={sfxOn} className={'settings-toggle' + (sfxOn ? ' is-on' : '')}
       onClick={() => { const next = !sfxOn; onSfx(next); if (next) sound.play('click'); }}>
       {sfxOn ? <Volume2 size={15} aria-hidden/> : <VolumeX size={15} aria-hidden/>}
       <span>{sfxOn ? 'ON' : 'OFF'}</span>
      </button>
     </div>
    </div>
   </>}
  </div>
 </dialog>;
}
