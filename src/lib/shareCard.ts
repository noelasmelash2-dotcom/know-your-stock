// Draws a 1080×1350 share image (Instagram portrait size; fine for TikTok and
// X too) of a stock's scorecard, with the site's name on it. Website only.
import { money } from './explain';
import { fairValue, overall, scorecard } from './scores';
import type { StockData } from './types';

const W = 1080, H = 1350;
const C = { bg: '#0b0f1a', card: '#131a2a', ink: '#e8ecf5', mute: '#8a93a8', line: '#222b3f', teal: '#3de0c5', red: '#ff6b81', gold: '#f5c84c' };
const gradeColor = (s: number | null) => (s == null ? '#6b7280' : s >= 4.5 ? '#0a8f4e' : s >= 3 ? '#5b8c2a' : s >= 2 ? '#c27c0e' : '#d92d20');

export async function makeShareCard(d: StockData, site: string): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  if (!x) return null;
  const font = (px: number, weight = 700) => `${weight} ${px}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;

  x.fillStyle = C.bg; x.fillRect(0, 0, W, H);
  // Header
  x.fillStyle = C.teal; x.font = font(34, 800); x.fillText('KNOW YOUR STOCK', 72, 110);
  x.fillStyle = C.mute; x.font = font(30, 600); x.fillText([d.symbol, d.exchange].filter(Boolean).join(' · '), 72, 190);
  x.fillStyle = C.ink; x.font = font(64, 800);
  const name = d.name.length > 26 ? `${d.name.slice(0, 25)}…` : d.name;
  x.fillText(name, 72, 262);
  if (d.price != null) {
    x.font = font(96, 800); x.fillText(money(d.price, d.currency), 72, 378);
    if (d.changePct != null) {
      const up = d.changePct >= 0;
      x.fillStyle = up ? C.teal : C.red; x.font = font(38, 700);
      x.fillText(`${up ? '▲' : '▼'} ${Math.abs(d.changePct).toFixed(2)}% today`, 72, 436);
    }
  }

  // Scorecard grid: 6 tiles
  const F = scorecard(d);
  const o = overall(F);
  const top = 500, tileW = (W - 72 * 2 - 24) / 2, tileH = 120;
  F.forEach((f, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const tx = 72 + col * (tileW + 24), ty = top + row * (tileH + 20);
    x.fillStyle = C.card; roundRect(x, tx, ty, tileW, tileH, 22); x.fill();
    x.fillStyle = gradeColor(f.score); roundRect(x, tx + 20, ty + 22, 92, 76, 16); x.fill();
    x.fillStyle = '#ffffff'; x.font = font(44, 800); x.textAlign = 'center'; x.fillText(f.grade, tx + 66, ty + 76); x.textAlign = 'left';
    x.fillStyle = C.ink; x.font = font(38, 700); x.fillText(f.label, tx + 136, ty + 74);
  });

  // Fair value + takeaway
  let y = top + 3 * (tileH + 20) + 40;
  const fv = fairValue(d);
  x.fillStyle = C.card; roundRect(x, 72, y, W - 144, 200, 26); x.fill();
  x.fillStyle = C.mute; x.font = font(30, 600); x.fillText('Is the price fair?', 104, y + 60);
  if (fv) {
    x.fillStyle = fv.stars >= 4 ? C.teal : fv.stars <= 2 ? C.red : C.ink; x.font = font(54, 800); x.fillText(fv.verdict, 104, y + 130);
    x.fillStyle = C.gold; x.font = font(50, 700); x.textAlign = 'right'; x.fillText('★'.repeat(fv.stars) , W - 104, y + 130); x.textAlign = 'left';
    x.fillStyle = C.mute; x.font = font(28, 500); x.fillText(`Rough estimate ${money(fv.low, d.currency)} – ${money(fv.high, d.currency)}`, 104, y + 176);
  } else {
    x.fillStyle = C.ink; x.font = font(40, 700); x.fillText('Not enough history to estimate', 104, y + 130);
  }
  y += 250;
  if (o) {
    x.fillStyle = C.ink; x.font = font(36, 600);
    x.fillText(`Strongest: ${o.best.label.toLowerCase()} (${o.best.grade})   Weakest: ${o.worst.label.toLowerCase()} (${o.worst.grade})`, 72, y);
  }
  // Footer
  x.fillStyle = C.line; x.fillRect(72, H - 130, W - 144, 2);
  x.fillStyle = C.teal; x.font = font(36, 800); x.fillText(site, 72, H - 70);
  x.fillStyle = C.mute; x.font = font(26, 500); x.textAlign = 'right'; x.fillText('Education, not financial advice', W - 72, H - 70); x.textAlign = 'left';

  return new Promise((res) => cv.toBlob((b) => res(b), 'image/png'));
}

function roundRect(x: CanvasRenderingContext2D, rx: number, ry: number, w: number, h: number, r: number) {
  x.beginPath();
  x.moveTo(rx + r, ry); x.arcTo(rx + w, ry, rx + w, ry + h, r); x.arcTo(rx + w, ry + h, rx, ry + h, r);
  x.arcTo(rx, ry + h, rx, ry, r); x.arcTo(rx, ry, rx + w, ry, r); x.closePath();
}
