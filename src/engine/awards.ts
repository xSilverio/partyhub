// Gece ödülleri: puanı etkilemeyen unvanlar; oyun sırasında tutulan sayaçlardan çıkar.
import type { Player, Stat } from '../types';

const AWARDS: { stat: Stat; icon: string; title: string; unit: string }[] = [
  { stat: 'confessed', icon: '🙊', title: 'Açık Kitap', unit: 'itiraf' },
  { stat: 'dared', icon: '🔥', title: 'En Cesur', unit: 'cesaret görevi' },
  { stat: 'dueled', icon: '⚔️', title: 'Düello Canavarı', unit: 'düello galibiyeti' },
  { stat: 'voted', icon: '🌟', title: 'Gecenin Yıldızı', unit: 'En Çok Kim oyu' },
  { stat: 'guessed', icon: '🕵️', title: 'Dedektif', unit: 'doğru tahmin' },
  { stat: 'mystery', icon: '🎭', title: 'En Gizemli', unit: 'kez yanılttı' },
];

export function awards(players: Player[]) {
  return AWARDS.flatMap(({ stat, icon, title, unit }) => {
    const best = Math.max(0, ...players.map((p) => p.stats?.[stat] ?? 0));
    if (!best) return [];
    const names = players.filter((p) => p.stats?.[stat] === best).map((p) => p.name);
    return [{ icon, title, names, detail: `${best} ${unit}` }];
  });
}
