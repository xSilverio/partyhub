// #/tv: kayıtlı bir partiye dön ya da yeni parti aç.
import { useEffect, useState } from 'preact/hooks';
import { partyStore } from '../engine/parties';

export function PartyPicker({ slot }: { slot: string }) {
  const [store] = useState(() => partyStore());
  const [parties, setParties] = useState(() => store.list());
  const link = (code: string) => `#/tv?oda=${code}${slot ? `&p=${slot}` : ''}`;
  const create = () => location.replace(link(store.create()));

  // İlk kullanım: seçecek bir şey yoksa doğrudan yeni parti.
  useEffect(() => {
    if (!store.list().length) create();
  }, []);

  return (
    <main class="join col">
      <h1>Partiler</h1>
      <button class="primary" onClick={create}>➕ Yeni parti</button>
      {parties.map((p) => {
        const names = Object.values(p.state.players).filter((x) => x.status === 'active').map((x) => x.name);
        return (
          <div class="row nowrap" key={p.state.code}>
            <a class="grow" href={link(p.state.code)}>
              <button class="party">
                <b>{p.state.code}</b>
                <span class="muted">{names.length ? names.join(', ') : 'Henüz kimse yok'}</span>
                <span class="muted">{new Date(p.updatedAt).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })}</span>
              </button>
            </a>
            <button
              aria-label={`${p.state.code} partisini sil`}
              onClick={() => confirm(`${p.state.code} partisi ve skorları silinsin mi?`) && (store.remove(p.state.code), setParties(store.list()))}
            >
              🗑️
            </button>
          </div>
        );
      })}
    </main>
  );
}
