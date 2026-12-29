// TV sahnesinde hangi oyuncunun karakteri, hangi rolde görünecek.
// Yalnızca herkese açık görünümü okur: TV'ye gitmeyen bir bilgi (rol, yazar, oy) buradan da çıkamaz.
import type { PublicGame, PublicView } from '../../engine/views';

type Players = PublicView['players'];
/** talk: anlatıyor, act: sessizce canlandırıyor. */
export type Pose = 'idle' | 'happy' | 'shock' | 'talk' | 'act' | 'dead';

export interface Actor {
  id: string;
  name: string;
  avatar?: string;
  label?: string;
  pose: Pose;
}

export interface Cast {
  /** Sahnenin ortasındakiler. */
  lead: Actor[];
  /** İki yandakiler: takım, seyirci, köy halkı. */
  crowd: Actor[];
  /** Kimliği henüz gizli olan kişi; herkes için aynı siluet çizilir. */
  mystery?: string;
}

/** Oylama satırının ("Ada · 3 oy") ya da tek kişilik satırın ("Ada") oyuncusu. */
export function ownerOf(label: string, players: Players) {
  const cut = label.lastIndexOf(' · ');
  return players.find((p) => p.name === label || (cut > 0 && p.name === label.slice(0, cut)));
}

/** Sonuç satırındaki adların oyuncuları; satır ad listesi değilse (kelimeler, yüzdeler) boş. */
export function facesOf(g: PublicGame, names: string[], players: Players): Players {
  // Tabu sonucunda satırlar bilinen kelimelerdir; bir kelime oyuncu adına denk gelebilir.
  if (g.id === 'taboo' && g.phase === 'result') return [];
  const found = names.map((n) => players.find((p) => p.name === n));
  return found.every((p) => p) ? (found as Players) : [];
}

export function castOf(g: PublicGame, players: Players): Cast {
  const actor = (id: string | undefined, pose: Pose, label?: string): Actor[] =>
    players.filter((p) => p.id === id).map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, label, pose }));
  const all = (list: Players, pose: (id: string) => Pose = () => 'idle') => list.flatMap((p) => actor(p.id, pose(p.id)));
  const crew = players.filter((p) => g.crew?.includes(p.id));
  const answered = (id: string): Pose => (g.answered?.includes(id) ? 'happy' : 'idle');
  const nobody: Cast = { lead: [], crowd: [] };

  switch (g.id) {
    case 'nhie':
      return g.reveal ? nobody : { lead: [], crowd: all(players, answered) };
    case 'lookalike': {
      if (g.phase === 'create') return { lead: [], crowd: all(players, answered) };
      // Kapışan ikisi kartta büyük portreyle durur; elemede sonuç kutuları karakterleri zaten gösterir.
      if (!g.reveal) return nobody;
      const won = g.reveal.lines.filter((l) => l.win).flatMap((l) => ownerOf(l.label, players)?.id ?? []);
      const duel = (g.rivals ?? []).length < 3 && g.steps?.names[g.steps.at] !== 'Eleme';
      return { lead: (duel ? g.rivals ?? [] : won.length === 1 ? won : []).flatMap((id) => actor(id, won.includes(id) ? 'happy' : 'shock')), crowd: [] };
    }
    case 'most_likely': {
      if (!g.reveal) return { lead: [], crowd: all(players, answered) };
      const top = g.reveal.lines.filter((l) => l.win).flatMap((l) => ownerOf(l.label, players) ?? []);
      // Oylar dağıldıysa öne çıkan kimse yoktur.
      return top.length > 3 ? nobody : { lead: top.flatMap((p) => actor(p.id, 'shock', 'En çok oy')), crowd: [] };
    }
    case 'truth_or_dare': {
      const done = g.phase === 'result' && !!g.title?.endsWith('✅');
      const pose: Pose = done ? 'happy' : 'idle';
      const label = g.phase === 'choose' ? 'Seçiyor' : g.phase === 'result' ? (done ? 'Tamamladı' : 'Pas geçti') : 'Sıra onda';
      return { lead: [...actor(g.activeId, pose, label), ...crew.flatMap((p) => actor(p.id, pose, 'Görev eşi'))], crowd: [] };
    }
    case 'know':
      return { lead: actor(g.subjectId, g.reveal ? 'happy' : 'idle', 'Hedef kişi'), crowd: [] };
    case 'whowrote':
      if (g.phase === 'write') return { lead: [], crowd: all(players, answered) };
      return g.subjectId ? { lead: actor(g.subjectId, 'happy', 'Yazan'), crowd: [] } : { ...nobody, mystery: 'Kim yazdı?' };
    case 'twotruths':
      if (g.phase === 'write') return { lead: [], crowd: all(players, answered) };
      return { lead: actor(g.activeId, g.reveal ? 'happy' : 'talk', 'Onun cümleleri'), crowd: [] };
    case 'taboo': {
      const pose: Pose = g.phase === 'play' ? 'talk' : g.phase === 'result' ? 'happy' : 'idle';
      const label = g.phase === 'ready' ? 'Sırada anlatacak' : g.phase === 'play' ? 'Anlatıyor' : 'Anlattı';
      // Takım yalnızca anlatım sırasında yanındadır; hazırlıkta iki takım da altta listelenir.
      return { lead: actor(g.activeId, pose, label), crowd: g.phase === 'play' ? all(crew) : [] };
    }
    case 'charades': {
      const watching = (...on: (string | undefined)[]) => all(players.filter((p) => !on.includes(p.id)));
      if (g.phase !== 'result') return { lead: actor(g.activeId, g.phase === 'play' ? 'act' : 'idle', g.phase === 'play' ? 'Sahnede' : 'Sırada'), crowd: watching(g.activeId) };
      const won = actor(g.subjectId, 'happy', 'İlk bilen');
      return { lead: [...won, ...actor(g.activeId, won.length ? 'happy' : 'shock', 'Canlandıran')], crowd: [] };
    }
    case 'vampire': {
      if (g.reveal) return nobody;
      // Gece ve oylamada herkes aynı durur; kimin seçim yaptığı duruştan anlaşılmaz.
      const village = all(crew.filter((p) => p.id !== g.subjectId), (id) => (g.alive?.includes(id) ? 'idle' : 'dead'));
      return { lead: actor(g.subjectId, 'shock', 'Aday'), crowd: village };
    }
    default:
      return nobody;
  }
}
