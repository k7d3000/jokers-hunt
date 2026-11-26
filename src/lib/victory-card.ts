export type VictoryCardData = {
 teamName: string;
 members: string[];
 elapsedLabel: string;
 rankLabel: string;
 totalCards: number;
};

const JOKER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 218">
 <defs>
  <g id="f" stroke="#131d2a" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round">
   <path d="M32 111 37 88 53 77 91 76 112 89 121 111Z" fill="#146fa9"/>
   <path d="M63 89 84 82 103 111H76Z" fill="#cf5a83"/>
   <path d="M36 104 49 93 51 111H35ZM110 94l10 17h-18Z" fill="#ffd52f"/>
   <path d="m64 99 9-9 9 9-9 10Z" fill="#fff7e4"/>
   <path d="M73 94c-1 2-4 3-4 5 0 2 3 2 4 0l-1 3h2l-1-3c2 2 4 2 4 0 0-2-3-3-4-5Z" fill="#131d2a" stroke="none"/>
   <path d="M49 73q20 12 46-1l5 8-10-1-3 9-8-5-7 9-6-8-9 4-1-8-11-1Z" fill="#ffd52f"/>
   <path d="M57 51q15-10 31 0l-1 13-8 12-12 1-9-9Z" fill="#fff7e4"/>
   <path d="M68 62h1m10-2h1m-7 9q4 2 7-2m-5-5 1 3-2 1" fill="none"/>
   <path d="M55 60C47 56 45 45 49 35c-9-5-16-1-19 6 1-17 13-27 28-18l10 9C66 17 73 9 80 8c-2 9 0 14 5 24 11-12 25-10 30 1-8-3-14 4-19 19Z" fill="#146fa9"/>
   <path d="M68 32C66 17 73 9 80 8c-2 9 0 14 5 24l-9 8Zm17 0c11-12 25-10 30 1-8-3-14 4-19 19l-13-4Z" fill="#cf5a83"/>
   <path d="m49 47 46-8 2 12-44 9Z" fill="#ffd52f"/>
   <path d="m55 50 4-5 5 4-4 6Zm13-2 4-5 5 4-4 5Zm13-3 4-5 5 4-4 6Z" fill="#b9446f" stroke="none"/>
   <path d="M105 105 121 62" fill="none" stroke-width="4"/>
   <path d="M116 60q-6-7 0-13l4 5 5-8 3 9 6-2q-1 10-10 13Z" fill="#cf5a83"/>
   <path d="M120 57q5 2 9-1" fill="none"/>
   <circle cx="30" cy="42" r="3.6" fill="#ffd52f"/><circle cx="80" cy="8" r="3.6" fill="#ffd52f"/>
   <circle cx="115" cy="34" r="3.6" fill="#ffd52f"/>
  </g>
 </defs>
 <rect x="2" y="2" width="146" height="214" rx="5" fill="#fffaf0" stroke="#131d2a" stroke-width="3"/>
 <rect x="10" y="10" width="130" height="198" rx="1" fill="none" stroke="#b9446f" stroke-width=".85"/>
 <path d="m75 15 50 94-50 94-50-94Z" fill="#146fa9" opacity=".09"/>
 <use href="#f"/>
 <use href="#f" transform="rotate(180 75 109)"/>
 <path d="M31 109h88" stroke="#131d2a" stroke-width="1.6"/>
 <g fill="#131d2a" font-family="Georgia, serif" font-size="10" font-weight="900" letter-spacing="2.4">
  <text transform="translate(20 16) rotate(90)">JOKER</text>
  <text transform="translate(130 202) rotate(-90)">JOKER</text>
 </g>
 <path d="m21 195 3 4 4-4-4-5ZM129 23l3 4 4-4-4-5Z" fill="#b9446f"/>
</svg>`;

function roundedRect(
 ctx: CanvasRenderingContext2D,
 x: number,
 y: number,
 w: number,
 h: number,
 r: number
) {
 ctx.beginPath();
 ctx.moveTo(x + r, y);
 ctx.arcTo(x + w, y, x + w, y + h, r);
 ctx.arcTo(x + w, y + h, x, y + h, r);
 ctx.arcTo(x, y + h, x, y, r);
 ctx.arcTo(x, y, x + w, y, r);
 ctx.closePath();
}

function loadSvgImage(svg: string): Promise<HTMLImageElement | null> {
 return new Promise(resolve => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => resolve(null);
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
 });
}

function fitText(
 ctx: CanvasRenderingContext2D,
 text: string,
 maxWidth: number,
 maxSize: number,
 minSize: number,
 weightFont: (size: number) => string
) {
 let size = maxSize;
 while (size > minSize) {
  ctx.font = weightFont(size);
  if (ctx.measureText(text).width <= maxWidth) return size;
  size -= 2;
 }
 ctx.font = weightFont(minSize);
 return minSize;
}

function truncateToWidth(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
 if (ctx.measureText(text).width <= maxWidth) return text;
 let out = text;
 while (out.length > 1 && ctx.measureText(out + '…').width > maxWidth) {
  out = out.slice(0, -1);
 }
 return out + '…';
}

export async function downloadVictoryCard(data: VictoryCardData): Promise<void> {
 const W = 1080;
 const H = 1520;
 const canvas = document.createElement('canvas');
 canvas.width = W;
 canvas.height = H;
 const ctx = canvas.getContext('2d');
 if (!ctx) throw new Error('Could not prepare the victory card image.');

 // Outer deep navy backdrop with subtle grid
 const bgGrad = ctx.createLinearGradient(0, 0, W, H);
 bgGrad.addColorStop(0, '#0d2b47');
 bgGrad.addColorStop(1, '#144c78');
 ctx.fillStyle = bgGrad;
 ctx.fillRect(0, 0, W, H);

 ctx.strokeStyle = 'rgba(255, 247, 228, 0.06)';
 ctx.lineWidth = 2;
 for (let x = 0; x <= W; x += 48) {
  ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
 }
 for (let y = 0; y <= H; y += 48) {
  ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
 }

 // Scattered decorative confetti dots on outer mat
 const confettiDots: [number, number, number, string][] = [
  [110, 120, 9, '#ffd52f'], [970, 130, 8, '#cf5a83'], [95, 1390, 8, '#cf5a83'],
  [985, 1380, 9, '#ffd52f'], [210, 62, 5, '#fff7e4'], [870, 62, 5, '#fff7e4']
 ];
 for (const [cx, cy, r, fill] of confettiDots) {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
 }

 // Collector card frame shadow + cream card surface
 const pad = 64;
 const cardX = pad;
 const cardY = pad;
 const cardW = W - pad * 2;
 const cardH = H - pad * 2;

 ctx.fillStyle = '#ffd52f';
 roundedRect(ctx, cardX + 14, cardY + 14, cardW, cardH, 26);
 ctx.fill();

 ctx.fillStyle = '#fffaf0';
 roundedRect(ctx, cardX, cardY, cardW, cardH, 26);
 ctx.fill();
 ctx.lineWidth = 6;
 ctx.strokeStyle = '#131d2a';
 ctx.stroke();

 // Inner ornamental double border
 ctx.lineWidth = 2.5;
 ctx.strokeStyle = 'rgba(185, 68, 111, 0.52)';
 roundedRect(ctx, cardX + 24, cardY + 24, cardW - 48, cardH - 48, 16);
 ctx.stroke();

 // Corner playing card suits
 ctx.font = 'bold 42px Georgia, serif';
 ctx.textAlign = 'center';
 ctx.textBaseline = 'middle';
 ctx.fillStyle = '#146fa9';
 ctx.fillText('♠', cardX + 60, cardY + 62);
 ctx.fillText('♣', cardX + cardW - 60, cardY + cardH - 62);
 ctx.fillStyle = '#b9446f';
 ctx.fillText('♥', cardX + cardW - 60, cardY + 62);
 ctx.fillText('♦', cardX + 60, cardY + cardH - 62);

 // Top badge
 const badgeW = 470;
 const badgeH = 48;
 const badgeX = (W - badgeW) / 2;
 const badgeY = cardY + 58;
 ctx.fillStyle = '#0d2b47';
 roundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 24);
 ctx.fill();
 ctx.fillStyle = '#ffd52f';
 ctx.font = '900 20px "Archivo", Arial, sans-serif';
 ctx.fillText("THE JOKER'S HUNT  ·  VICTORY CARD", W / 2, badgeY + badgeH / 2 + 1);

 // Title
 ctx.fillStyle = '#131d2a';
 ctx.font = '900 66px "Archivo Black", "Arial Black", Arial, sans-serif';
 ctx.fillText('YOU OUTSMARTED', W / 2, cardY + 178);
 ctx.fillStyle = '#b9446f';
 ctx.fillText('THE JOKER.', W / 2, cardY + 252);

 // Dashed circle halo behind Joker artwork
 const haloY = cardY + 492;
 ctx.save();
 ctx.fillStyle = 'rgba(20, 111, 169, 0.08)';
 ctx.beginPath();
 ctx.arc(W / 2, haloY, 198, 0, Math.PI * 2);
 ctx.fill();
 ctx.setLineDash([15, 12]);
 ctx.lineCap = 'round';
 ctx.lineWidth = 4;
 ctx.strokeStyle = 'rgba(185, 68, 111, 0.58)';
 ctx.beginPath();
 ctx.arc(W / 2, haloY, 214, 0, Math.PI * 2);
 ctx.stroke();
 ctx.restore();

 // Sparkles around Joker halo
 ctx.fillStyle = '#ffd52f';
 ctx.font = 'bold 40px Georgia, serif';
 ctx.fillText('✦', W / 2 - 235, haloY - 125);
 ctx.fillStyle = '#146fa9';
 ctx.font = 'bold 34px Georgia, serif';
 ctx.fillText('✧', W / 2 + 235, haloY + 120);
 ctx.fillStyle = '#b9446f';
 ctx.font = 'bold 28px Georgia, serif';
 ctx.fillText('✦', W / 2 + 225, haloY - 135);

 // Joker card artwork
 const jokerW = 248;
 const jokerH = 360;
 const jokerX = (W - jokerW) / 2;
 const jokerY = haloY - jokerH / 2;

 ctx.save();
 ctx.shadowColor = 'rgba(13, 43, 71, 0.28)';
 ctx.shadowBlur = 28;
 ctx.shadowOffsetY = 14;
 ctx.fillStyle = '#fffaf0';
 roundedRect(ctx, jokerX, jokerY, jokerW, jokerH, 12);
 ctx.fill();
 ctx.restore();

 const jokerImg = await loadSvgImage(JOKER_SVG);
 if (jokerImg) {
  ctx.drawImage(jokerImg, jokerX, jokerY, jokerW, jokerH);
 } else {
  ctx.strokeStyle = '#131d2a';
  ctx.lineWidth = 5;
  roundedRect(ctx, jokerX, jokerY, jokerW, jokerH, 12);
  ctx.stroke();
  ctx.fillStyle = '#b9446f';
  ctx.font = '900 44px "Archivo Black", Arial, sans-serif';
  ctx.fillText('JOKER', W / 2, haloY);
 }

 // Team name banner
 const teamLabelY = cardY + 754;
 ctx.fillStyle = '#146fa9';
 ctx.font = '900 20px "Archivo", Arial, sans-serif';
 ctx.fillText('WINNING TEAM', W / 2, teamLabelY);

 const teamName = (data.teamName || 'Mystery Crew').trim();
 const teamSize = fitText(
  ctx,
  teamName,
  cardW - 140,
  62,
  30,
  s => `900 ${s}px "Archivo Black", "Arial Black", Arial, sans-serif`
 );
 ctx.fillStyle = '#131d2a';
 ctx.font = `900 ${teamSize}px "Archivo Black", "Arial Black", Arial, sans-serif`;
 ctx.fillText(truncateToWidth(ctx, teamName, cardW - 140), W / 2, teamLabelY + 56);

 // Participants / Crew box
 const cleanMembers = Array.from(
  new Set(data.members.map(m => m.trim()).filter(Boolean))
 );
 const rosterY = cardY + 868;
 const rosterW = cardW - 132;
 const rosterX = (W - rosterW) / 2;
 const rosterH = cleanMembers.length > 2 ? 190 : 132;

 ctx.fillStyle = '#fff3d1';
 roundedRect(ctx, rosterX, rosterY, rosterW, rosterH, 16);
 ctx.fill();
 ctx.lineWidth = 3;
 ctx.strokeStyle = '#131d2a';
 ctx.stroke();

 ctx.fillStyle = '#b9446f';
 ctx.font = '900 18px "Archivo", Arial, sans-serif';
 ctx.fillText('CREW MEMBERS', W / 2, rosterY + 34);

 const shownMembers = cleanMembers.length ? cleanMembers.slice(0, 6) : [teamName];
 const cols = shownMembers.length === 1 ? 1 : 2;
 const pillGapX = 18;
 const pillGapY = 14;
 const pillW = cols === 1 ? Math.min(460, rosterW - 60) : (rosterW - 68 - pillGapX) / 2;
 const pillH = 46;
 const rowsCount = Math.ceil(shownMembers.length / cols);
 const startY = rosterY + 56 + (rowsCount === 1 ? 10 : 0);

 shownMembers.forEach((member, idx) => {
  const row = Math.floor(idx / cols);
  const col = idx % cols;
  const itemsInRow = Math.min(cols, shownMembers.length - row * cols);
  const rowWidth = itemsInRow * pillW + (itemsInRow - 1) * pillGapX;
  const px = (W - rowWidth) / 2 + col * (pillW + pillGapX);
  const py = startY + row * (pillH + pillGapY);

  ctx.fillStyle = '#ffffff';
  roundedRect(ctx, px, py, pillW, pillH, 10);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(19, 29, 42, 0.25)';
  ctx.stroke();

  ctx.fillStyle = '#131d2a';
  ctx.font = '800 22px "Archivo", Arial, sans-serif';
  const label = (idx === 0 ? '★ ' : '✦ ') + member;
  ctx.fillText(truncateToWidth(ctx, label, pillW - 28), px + pillW / 2, py + pillH / 2 + 1);
 });

 // Stats strip (Time, Rank, Cards)
 const statsY = rosterY + rosterH + 28;
 const statsW = rosterW;
 const statsX = rosterX;
 const statsH = 128;

 ctx.fillStyle = '#0d2b47';
 roundedRect(ctx, statsX, statsY, statsW, statsH, 16);
 ctx.fill();
 ctx.lineWidth = 3;
 ctx.strokeStyle = '#131d2a';
 ctx.stroke();

 const statItems: [string, string][] = [
  ['FINISH TIME', data.elapsedLabel],
  ['CURRENT PLACE', data.rankLabel],
  ['CARDS COLLECTED', `${data.totalCards} / ${data.totalCards}`]
 ];
 const colW = statsW / statItems.length;
 statItems.forEach(([label, val], i) => {
  const cx = statsX + colW * i + colW / 2;
  if (i > 0) {
   ctx.strokeStyle = 'rgba(255, 247, 228, 0.2)';
   ctx.lineWidth = 2;
   ctx.beginPath();
   ctx.moveTo(statsX + colW * i, statsY + 24);
   ctx.lineTo(statsX + colW * i, statsY + statsH - 24);
   ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 247, 228, 0.72)';
  ctx.font = '800 16px "Archivo", Arial, sans-serif';
  ctx.fillText(label, cx, statsY + 42);
  ctx.fillStyle = i === 1 ? '#ffd52f' : '#fff7e4';
  ctx.font = '900 34px "Archivo Black", "Arial Black", Arial, sans-serif';
  ctx.fillText(val, cx, statsY + 88);
 });

 // Footer line
 const dateStr = new Date().toLocaleDateString('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric'
 });
 ctx.fillStyle = '#5a6575';
 ctx.font = '800 18px "Archivo", Arial, sans-serif';
 ctx.fillText(`MASTER OF THE DECK  ·  ${dateStr.toUpperCase()}`, W / 2, cardY + cardH - 58);

 // Export and trigger file download
 const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
 if (!blob) throw new Error('Could not export the victory card.');

 const safeSlug = teamName
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '') || 'team';
 const fileName = `jokers-hunt-${safeSlug}-victory.png`;

 const url = URL.createObjectURL(blob);
 try {
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
 } finally {
  setTimeout(() => URL.revokeObjectURL(url), 4000);
 }
}
