// Karakter oluşturucunun seçenekleri. Karakter, her seçeneğin sıra numarasından oluşan kısa bir koddur ("0.2.1…").
import type { Hair, Look } from './ui/scenes/pixel/people';

const BODIES: { name: string; body: Look['body'] }[] = [
  { name: 'Uzun ince', body: { leg: 50, torso: 40, shoulder: 17, waist: 11, hip: 15, head: [20, 22], jaw: 0.5, arm: 5, thigh: 6.5 } },
  { name: 'Kıvrımlı', body: { leg: 41, torso: 38, shoulder: 19, waist: 15, hip: 21, head: [21, 21], jaw: 0.66, arm: 6, thigh: 8.5 } },
  { name: 'Geniş omuzlu', body: { leg: 50, torso: 46, shoulder: 27, waist: 18, hip: 17, head: [20, 22], jaw: 0.84, arm: 7.5, thigh: 8 } },
  { name: 'Minyon', body: { leg: 31, torso: 32, shoulder: 15, waist: 12, hip: 13, head: [23, 22], jaw: 0.56, arm: 4.8, thigh: 6 } },
  { name: 'Tombul', body: { leg: 33, torso: 38, shoulder: 18, waist: 20, hip: 22, head: [21, 20], jaw: 0.72, arm: 6, thigh: 8.5 } },
  { name: 'Tıknaz', body: { leg: 36, torso: 44, shoulder: 23, waist: 23, hip: 19, head: [21, 21], jaw: 0.74, arm: 6.5, thigh: 7.5 } },
];
const SKINS = ['#ffd2ac', '#ffc292', '#f2b284', '#e09c6c', '#c8845a', '#b8744c', '#8c5434', '#66402c'];
const HAIRS: [Hair, string][] = [
  ['short', 'Dağınık'], ['long', 'Uzun'], ['bob', 'Küt'], ['ponytail', 'At kuyruğu'], ['bun', 'Topuz'],
  ['curly', 'Kıvırcık'], ['buzz', 'Üç numara'], ['bald', 'Kel'], ['elder', 'Sakallı'], ['cap', 'Şapka'],
];
const HAIR_COLORS = ['#2c2030', '#5a3424', '#84482a', '#d4582c', '#f8b838', '#ece0b0', '#d8d4e8', '#a44cbc', '#3c78d0', '#e85c90', '#3f9a68'];
const EYES = ['#6b3f22', '#a86428', '#2f8a50', '#2484c0', '#5c6478', '#8438a8'];
const OUTFITS: [Look['outfit'], string][] = [
  ['hoodie', 'Kapüşonlu'], ['cardigan', 'Hırka'], ['jacket', 'Ceket'], ['overalls', 'Askılı tulum'], ['apron', 'Önlük'], ['vest', 'Yelek'],
];
const CLOTHES = ['#cc3850', '#f09a2c', '#f4cc3c', '#3f9a58', '#2cb4a4', '#48a0d8', '#4a58c4', '#8c50b8', '#ec7496', '#e8e0ec', '#4a4458'];
const PANTS = ['#3c5cac', '#4a4870', '#2c2838', '#8a5a40', '#6c4a90', '#5a7a48', '#a83c50'];
const EXTRAS: [Look['extra'], string][] = [
  [undefined, 'Yok'], ['glasses', 'Gözlük'], ['freckles', 'Çil'], ['earrings', 'Küpe'], ['stubble', 'Kirli sakal'], ['cane', 'Baston'],
];

/** Oluşturucu ekranındaki satırlar; kodun sırası da budur. `swatch` renk seçimlerinde gösterilir. */
export const OPTIONS: { label: string; values: { name: string; swatch?: string }[] }[] = [
  { label: 'Vücut', values: BODIES.map((b) => ({ name: b.name })) },
  { label: 'Ten', values: SKINS.map((c, i) => ({ name: `${i + 1}`, swatch: c })) },
  { label: 'Saç', values: HAIRS.map(([, name]) => ({ name })) },
  { label: 'Saç rengi', values: HAIR_COLORS.map((c, i) => ({ name: `${i + 1}`, swatch: c })) },
  { label: 'Göz', values: EYES.map((c, i) => ({ name: `${i + 1}`, swatch: c })) },
  { label: 'Kıyafet', values: OUTFITS.map(([, name]) => ({ name })) },
  { label: 'Kıyafet rengi', values: CLOTHES.map((c, i) => ({ name: `${i + 1}`, swatch: c })) },
  { label: 'Pantolon', values: PANTS.map((c, i) => ({ name: `${i + 1}`, swatch: c })) },
  { label: 'Aksesuar', values: EXTRAS.map(([, name]) => ({ name })) },
];

export const randomAvatar = (rng: () => number = Math.random) => OPTIONS.map((o) => Math.floor(rng() * o.values.length));
export const encodeAvatar = (picks: number[]) => picks.join('.');

export function decodeAvatar(code: string | undefined): number[] | null {
  const picks = /^\d{1,2}(\.\d{1,2})*$/.test(code ?? '') ? code!.split('.').map(Number) : [];
  return picks.length === OPTIONS.length && picks.every((v, i) => v < OPTIONS[i]!.values.length) ? picks : null;
}
export const isAvatar = (code: string) => !!decodeAvatar(code);

const made = new Map<string, Look>();
export function lookOf(code: string | undefined): Look | null {
  const picks = decodeAvatar(code);
  if (!picks) return null;
  let look = made.get(code!);
  if (!look) {
    const [body, skin, hair, hairColor, eyes, outfit, color, pants, extra] = picks as [number, number, number, number, number, number, number, number, number];
    look = {
      body: BODIES[body]!.body,
      skin: SKINS[skin]!,
      hair: HAIRS[hair]![0],
      hairColor: HAIR_COLORS[hairColor]!,
      eyes: EYES[eyes]!,
      outfit: OUTFITS[outfit]![0],
      shirt: CLOTHES[color]!,
      accent: OUTFITS[outfit]![0] === 'vest' ? '#5e8a4a' : '#f4586c',
      pants: PANTS[pants]!,
      shoes: '#7a4430',
      extra: EXTRAS[extra]![0],
    };
    if (made.size > 200) made.clear();
    made.set(code!, look);
  }
  return look;
}
