import { CourtArtwork } from './HuntArtwork';

export default function CheckpointPoster({
 stage,
 qr
}: {
 stage: { position: number; title: string; suit: string; locationLabel?: string; backupCode: string };
 qr: string;
}) {
 const num = String(stage.position).padStart(2, '0');
 const isRed = stage.suit === '♥' || stage.suit === '♦';
 return (
  <article className="checkpoint-poster">
   {/* Top Cobalt Festival Masthead */}
   <div className="poster-masthead">
    <svg className="poster-starburst" viewBox="0 0 100 100" aria-hidden="true">
     <polygon
      points="50,4 58,31 82,16 68,41 96,46 70,58 88,80 59,70 54,97 44,71 19,86 32,60 5,54 31,42 14,19 42,31"
      fill="#dc2e2a"
     />
    </svg>
    <div className="poster-brand-text">
     <span className="poster-brand-kicker">GUVOICES × GERMAN FESTIVAL</span>
     <strong className="poster-brand-title">THE JOKER&apos;S HUNT</strong>
    </div>
    <div className="poster-club-badges" aria-hidden="true">
     {/* eslint-disable-next-line @next/next/no-img-element */}
     <img src="/debate-logo.png" alt="" className="poster-club-badge" />
     {/* eslint-disable-next-line @next/next/no-img-element */}
     <img src="/german-logo.png" alt="" className="poster-club-badge" />
    </div>
   </div>

   {/* Crisp German Tricolor Divider Bar */}
   <div className="poster-tricolor" aria-hidden="true">
    <span />
    <span />
    <span />
   </div>

   {/* Main Editorial Cream Body */}
   <div className="poster-body">
    <svg className="poster-sparkle poster-sparkle-tr" viewBox="0 0 60 60" aria-hidden="true">
     <path
      d="M30 2 C33 20 40 27 58 30 C40 33 33 40 30 58 C27 40 20 33 2 30 C20 27 27 20 30 2 Z"
      fill="#ffd52f"
      stroke="#131d2a"
      strokeWidth="2.4"
     />
    </svg>
    <svg className="poster-sparkle poster-sparkle-bl" viewBox="0 0 60 60" aria-hidden="true">
     <path
      d="M30 4 C33 21 39 27 56 30 C39 33 33 39 30 56 C27 39 21 33 4 30 C21 27 27 21 30 4 Z"
      fill="#146fa9"
      opacity="0.22"
     />
    </svg>

    {/* Stage Title Header */}
    <header className="poster-stage-head">
     <span className="poster-stage-pill">
      CHECKPOINT {num} <i aria-hidden="true">·</i> <em className={isRed ? 'is-red' : undefined}>{stage.suit}</em>
     </span>
     <h2>{stage.title}</h2>
    </header>

    {/* Detailed Playing-Card Focal Frame with Flanking Court Cards */}
    <div className="poster-card-stage">
     <span className="poster-peek poster-peek-left" aria-hidden="true">
      <CourtArtwork rank="Q" suit="♠" />
     </span>
     <span className="poster-peek poster-peek-right" aria-hidden="true">
      <CourtArtwork rank="K" suit="♦" />
     </span>

     <div className="poster-playing-card">
      {/* Symmetric Top-Left & Bottom-Right Card Indices */}
      <div className={'poster-card-corner poster-card-corner-tl' + (isRed ? ' is-red' : '')} aria-hidden="true">
       <b>{num}</b>
       <span>{stage.suit}</span>
      </div>
      <div className={'poster-card-corner poster-card-corner-br' + (isRed ? ' is-red' : '')} aria-hidden="true">
       <b>{num}</b>
       <span>{stage.suit}</span>
      </div>

      {/* Ornamental Inner Double Frame + Diamond Filigree */}
      <div className="poster-card-ornament">
       <span className="poster-filigree poster-filigree-top" aria-hidden="true">◆ ✦ ◆</span>
       <div className="poster-qr">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt={`Checkpoint ${stage.position} QR code`} />
       </div>
       <span className="poster-filigree poster-filigree-bottom" aria-hidden="true">◆ ✦ ◆</span>
      </div>
     </div>
    </div>

    {/* Scan Directive */}
    <div className="poster-instructions">
     <b>SCAN TO UNLOCK YOUR NEXT CLUE</b>
     <p>Point your phone camera here or open your team&apos;s in-app scanner</p>
    </div>

    {/* Clean Backup Code Ticket Stub */}
    <footer className="poster-backup-ticket">
     <div className="poster-backup-label">
      <span>CAN&apos;T SCAN THE QR?</span>
      <small>Enter this backup code in the app</small>
     </div>
     <strong className="poster-backup-value">{stage.backupCode}</strong>
    </footer>
   </div>
  </article>
 );
}
