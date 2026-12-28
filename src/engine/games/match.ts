// Yazım hatasına dayanıklı cevap eşleştirme.
const FOLD: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

/** Büyük/küçük harf, Türkçe karakter, noktalama, boşluk ve çift harf farklarını siler. */
export const normalize = (s: string) =>
  s
    .toLocaleLowerCase('tr')
    .replace(/[çğıöşüâîû]/g, (c) => FOLD[c]!)
    .replace(/[^a-z0-9]/g, '')
    .replace(/([a-z])\1+/g, '$1');

/** Ekleme, silme, değiştirme ve yan yana iki harfin yer değiştirmesi birer hatadır. */
function distance(a: string, b: string): number {
  const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i++) {
    rows[i] = [i];
    for (let j = 1; j <= b.length; j++) {
      let d = Math.min(rows[i - 1]![j]! + 1, rows[i]![j - 1]! + 1, rows[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, rows[i - 2]![j - 2]! + 1);
      rows[i]![j] = d;
    }
  }
  return rows[a.length]![b.length]!;
}

/** Çoğul eki. */
const stem = (s: string) => (s.length > 5 ? s.replace(/l[ae]r$/, '') : s);

export function sameAnswer(x: string, y: string): boolean {
  const a = stem(normalize(x));
  const b = stem(normalize(y));
  if (!a || !b) return x.trim() === y.trim();
  if (a === b) return true;
  // Sayılar ve kısa sözcüklerde tek harf anlamı değiştirir.
  if (/\d/.test(a + b)) return false;
  const short = Math.min(a.length, b.length);
  const allowed = short < 5 ? 0 : short < 9 ? 1 : 2;
  return distance(a, b) <= allowed;
}

/** Aynı sayılan cevapları gruplar; her grup oyuncu kimlikleridir. */
export function groupAnswers(entries: [string, string][]): string[][] {
  const groups: { ids: string[]; texts: string[] }[] = [];
  for (const [id, text] of entries) {
    const g = groups.find((x) => x.texts.some((t) => sameAnswer(t, text)));
    if (g) g.ids.push(id), g.texts.push(text);
    else groups.push({ ids: [id], texts: [text] });
  }
  return groups.map((g) => g.ids);
}
