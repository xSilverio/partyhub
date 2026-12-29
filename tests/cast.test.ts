// TV sahnesindeki karakterler: her oyunda doğru kişi görünür, gizli bilgi duruştan ya da sıradan anlaşılmaz.
import { describe, expect, it } from 'vitest';
import { castOf, facesOf, ownerOf } from '../src/ui/cards/cast-roles';
import type { GameId } from '../src/types';
import { party } from './engine';

const NAMES = ['Ada', 'Bora', 'Can', 'Derya', 'Ece'];

async function play(game: GameId, roll = 0) {
  const p = party(NAMES);
  await p.ready;
  p.roll = roll;
  await p.send('Ada', 'start_game', game);
  const pub = () => p.views().pub;
  const cast = () => castOf(pub().game!, pub().players);
  const lead = () => cast().lead.map((a) => a.id);
  const crowd = () => cast().crowd.map((a) => a.id);
  const all = async (value: (id: string) => string) => { for (const n of NAMES) await p.send(n, 'act', value(n)); };
  return { p, pub, cast, lead, crowd, all };
}

describe('sahnedeki karakterler', () => {
  it('Tabu: anlatan ortada, yalnızca takımı yanında', async () => {
    const t = await play('taboo');
    const describer = t.pub().game!.activeId!;
    expect(t.lead()).toEqual([describer]);
    await t.p.send(describer, 'act', 'start');
    expect(t.cast().lead[0]).toMatchObject({ id: describer, pose: 'talk', label: 'Anlatıyor' });
    const { privates } = t.p.views();
    const team = privates[describer]!.game!.team;
    expect(t.crowd()).toEqual(NAMES.filter((n) => n !== describer && privates[n]!.game!.team === team));
  });

  it('Tabu sonucunda kelimeler oyuncu sanılmaz', async () => {
    const t = await play('taboo');
    const g = { ...t.pub().game!, phase: 'result' };
    expect(facesOf(g, ['Ada', 'Can'], t.pub().players)).toEqual([]);
  });

  it('Sessiz Sinema: sahnedeki ortada, kalanlar seyirci; sonuçta ilk bilen', async () => {
    const t = await play('charades');
    await t.p.send('Ada', 'act', 'start');
    expect(t.lead()).toEqual(['Ada']);
    expect(t.crowd()).toEqual(['Bora', 'Can', 'Derya', 'Ece']);
    await t.p.send('Ada', 'act', 'Can');
    expect(t.lead()).toEqual(['Can', 'Ada']);
  });

  it('Doğruluk mu Cesaret mi: sırası gelen ve görev eşi', async () => {
    const t = await play('truth_or_dare');
    t.p.partnerDares = true;
    await t.p.send('Ada', 'act', 'dare');
    expect(t.lead()).toEqual(['Ada']);
    await t.p.send('Ada', 'act', 'Derya');
    expect(t.lead()).toEqual(['Ada', 'Derya']);
    await t.p.send('Ada', 'act', 'done');
    expect(t.cast().lead.map((a) => a.pose)).toEqual(['happy', 'happy']);
  });

  it('Beni Tanıyor musun: hedef kişi', async () => {
    const t = await play('know');
    expect(t.lead()).toEqual([t.pub().game!.subjectId]);
  });

  it('İki Doğru Bir Yalan: cümlelerin sahibi', async () => {
    const t = await play('twotruths');
    expect(t.crowd()).toEqual(NAMES);
    for (const line of ['bir', 'iki', 'üç']) await t.all((id) => `${id} ${line}`);
    expect(t.lead()).toEqual([t.pub().game!.activeId]);
  });

  it('oylama oyunlarında herkes, sonuçta en çok oy alan', async () => {
    const t = await play('most_likely');
    expect(t.crowd()).toEqual(NAMES);
    await t.all(() => 'Ece');
    expect(t.lead()).toEqual(['Ece']);
    expect(t.crowd()).toEqual([]);
  });

  it('Ben Hiç: herkes sahnede; sonuç satırlarının karakterleri bulunur', async () => {
    const t = await play('nhie');
    expect(t.crowd()).toEqual(NAMES);
    await t.all((id) => (id === 'Ada' ? 'yes' : 'no'));
    const { game, players } = t.pub();
    expect(game!.reveal!.lines.map((l) => facesOf(game!, l.names, players).map((p) => p.id))).toEqual([['Ada'], ['Bora', 'Can', 'Derya', 'Ece']]);
  });

  it('satır sahibi tam adla eşleşir', () => {
    const players = ['Ada', 'Ada 2'].map((id) => ({ id, name: id, online: true }));
    expect(ownerOf('Ada 2 · 3 oy', players)?.id).toBe('Ada 2');
    expect(ownerOf('Ada · 3 oy', players)?.id).toBe('Ada');
    expect(ownerOf('🙋 Yaptım', players)).toBeUndefined();
  });
});

describe('gizli bilgi sahneden anlaşılmaz', () => {
  it('Kim Yazdı: tahmin sırasında yalnızca siluet, yazar açıklanınca kendisi', async () => {
    const t = await play('whowrote', 0.6);
    await t.all((id) => `${id.length} cevap ${id.charCodeAt(0)}`);
    const author = t.p.state.game!.data as { order: string[]; at: number };
    const owner = author.order[author.at]!;
    expect(t.pub().game!.phase).toBe('guess');
    expect(t.cast()).toEqual({ lead: [], crowd: [], mystery: 'Kim yazdı?' });
    expect(JSON.stringify(t.pub().game)).not.toContain(`"${owner}"`);
    await t.p.send('Ada', 'next');
    expect(t.lead()).toEqual([owner]);
  });

  it('Vampir Köylü: gece sahnesi rollerden ve seçimlerden bağımsız', async () => {
    const scenes = new Set<string>();
    for (const roll of [0, 0.35, 0.7, 0.99]) {
      const t = await play('vampire', roll);
      expect(t.crowd()).toEqual(NAMES);
      await t.p.send('Ada', 'next');
      expect(t.pub().game!.phase).toBe('night');
      const before = JSON.stringify(t.cast());
      await t.p.send('Bora', 'act', 'Can');
      expect(JSON.stringify(t.cast())).toBe(before);
      scenes.add(before);
    }
    expect(scenes.size).toBe(1);
  });

  it('Vampir Köylü: ölen soluk görünür, aday karar anında öne çıkar', async () => {
    const t = await play('vampire');
    const data = t.p.state.game!.data as { alive: string[]; roles: Record<string, string>; phase: string; candidate: string | null };
    const out = NAMES.find((n) => data.roles[n] === 'villager') ?? NAMES.find((n) => data.roles[n] !== 'vampire')!;
    data.alive = data.alive.filter((x) => x !== out);
    expect(t.cast().crowd.filter((a) => a.pose === 'dead').map((a) => a.id)).toEqual([out]);
    data.candidate = data.alive[0]!;
    expect(t.lead()).toEqual([]);
    data.phase = 'verdict';
    expect(t.lead()).toEqual([data.alive[0]]);
  });

  it('cevap verenler ne seçtiğine göre ayrılmaz', async () => {
    const a = await play('nhie');
    const b = await play('nhie');
    await a.p.send('Bora', 'act', 'yes');
    await b.p.send('Bora', 'act', 'no');
    expect(a.cast()).toEqual(b.cast());
  });
});
