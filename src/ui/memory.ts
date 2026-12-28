// Gece hatırası: podyum, ödüller ve karakterler tek piksel görselde.
import { lookOf } from '../avatar';
import type { PublicView } from '../engine/views';
import { portrait } from './scenes/pixel/people';

const W = 540;
const INK = '#f4f1ff';
const DIM = '#a9a3d6';
const GOLD = '#ffd23d';

/** Sığmayan yazıyı kısaltır. */
function fit(g: CanvasRenderingContext2D, text: string, max: number): string {
  if (g.measureText(text).width <= max) return text;
  let s = text;
  while (s && g.measureText(`${s}…`).width > max) s = s.slice(0, -1);
  return `${s}…`;
}

export function drawMemory(pub: PublicView, when: Date): HTMLCanvasElement {
  const final = pub.final!;
  const others = pub.players.filter((p) => p.avatar);
  const perRow = 6;
  const height = 430 + final.awards.length * 44 + Math.ceil(others.length / perRow) * 120 + 60;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = height;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  g.textAlign = 'center';

  g.fillStyle = '#151238';
  g.fillRect(0, 0, W, height);
  // Sabit desenli yıldızlar ve çerçeve.
  g.fillStyle = '#4a4488';
  for (let i = 0; i < 90; i++) g.fillRect((i * 97) % W, (i * 211) % height, 3, 3);
  g.strokeStyle = GOLD;
  g.lineWidth = 6;
  g.strokeRect(9, 9, W - 18, height - 18);

  const write = (text: string, x: number, y: number, size: number, color = INK, max = W - 60) => {
    g.font = `${size}px 'Tiny5', ui-monospace, monospace`;
    g.fillStyle = color;
    g.fillText(fit(g, text, max), x, y);
  };
  const figure = (name: string, x: number, y: number, scale: number, happy: boolean) => {
    const look = lookOf(pub.players.find((p) => p.name === name)?.avatar);
    if (look) g.drawImage(portrait(look, happy ? 'happy' : 'idle'), x - 32 * scale, y - 88 * scale, 64 * scale, 88 * scale);
  };

  write('Party Hub · Gece Hatırası', W / 2, 56, 30, GOLD);
  write(when.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }), W / 2, 84, 18, DIM);

  // Podyum: ikinci solda, birinci ortada, üçüncü sağda.
  const places = [
    { rank: 1, x: W / 2, block: 120, color: GOLD },
    { rank: 2, x: W / 2 - 160, block: 95, color: '#c8d4ff' },
    { rank: 3, x: W / 2 + 160, block: 75, color: '#d9925a' },
  ];
  const floor = 390;
  for (const { rank, x, block, color } of places) {
    const p = final.podium[rank - 1];
    if (!p) continue;
    g.fillStyle = color;
    g.fillRect(x - 70, floor - block, 140, block);
    write(String(rank), x, floor - block + 34, 30, '#151238');
    write(`${p.score} puan`, x, floor - 12, 18, '#151238', 130);
    figure(p.name, x, floor - block, rank === 1 ? 1.5 : 1.25, true);
    write(p.name, x, floor + 26, 20, INK, 150);
  }

  let y = 460;
  for (const a of final.awards) {
    write(`${a.icon} ${a.title}: ${a.names.join(', ')}`, W / 2, y, 20);
    y += 44;
  }
  y += 10;
  others.forEach((p, i) => {
    const inRow = Math.min(perRow, others.length - Math.floor(i / perRow) * perRow);
    const x = W / 2 + (i % perRow - (inRow - 1) / 2) * 84;
    const top = y + Math.floor(i / perRow) * 120;
    figure(p.name, x, top + 90, 1, true);
    write(p.name, x, top + 108, 15, DIM, 80);
  });
  return c;
}

/** Telefonda paylaşım menüsünü açar; desteklenmiyorsa dosyayı indirir. */
export async function saveMemory(pub: PublicView): Promise<void> {
  await document.fonts?.load("20px 'Tiny5'", 'şığİ').catch(() => undefined);
  const blob = await new Promise<Blob | null>((done) => drawMemory(pub, new Date()).toBlob(done, 'image/png'));
  if (!blob) return;
  const file = new File([blob], 'party-hub-hatira.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      return await navigator.share({ files: [file] });
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
