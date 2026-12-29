// "Nasıl oynanır?" kartı: oyunun ilk turunda açık durur.
import { GAME_NAMES, type GameId } from '../types';

export const HOW: Record<GameId, string[]> = {
  ice_breaker: ['İki kişilik bir sohbet oyunu.', 'Ekrandaki soruyu birbirinize sorup cevaplayın.', 'Puan yok; amaç tanışmak.'],
  nhie: ['Ekranda bir “Ben hiç…” cümlesi çıkar.', 'Telefonundan “Yaptım” ya da “Yapmadım” de.', 'Yaptığını itiraf eden puan alır.'],
  truth_or_dare: ['Sırası gelen Doğruluk ya da Cesaret seçer.', 'Görevi yapınca “Yaptım” der, istemezse pas geçer.', 'Yalnızca tamamlayan puan alır.'],
  most_likely: ['Soruya en çok kim uyuyorsa ona oy ver.', 'Çoğunluğun seçtiği kişiye oy verenler puan alır.', 'Sonra kimin kime oy verdiği açılır.'],
  vampire: ['Telefonundaki rolünü gizli tut.', 'Gece herkes birini seçer; vampirlerin seçimi ölüm getirir.', 'Gündüz tartışıp bir şüpheliyi oylayın.', 'Köylüler tüm vampirleri, vampirler köyün yarısını hedefler.'],
  know: ['Her soru gruptan bir kişi hakkındadır.', 'O kişi doğrusunu, diğerleri tahminini seçer.', 'Doğru tahmin puan getirir.'],
  lookalike: ['Süre bitmeden telefonunda karakterini kendine benzet.', 'Karakterler ikişer ikişer kapışır; gerçeğine daha çok benzeyene oy ver.', 'Kapışan iki kişi oy vermez.', 'Her turu geçen puan alır, şampiyon en çoğunu.'],
  taboo: ['İki takım sırayla anlatır.', 'Anlatan, kelimeyi yasaklı sözcükleri kullanmadan anlatır; takımı süre dolmadan tahmin eder.', 'Rakip takım da kartı görür; yasaklı söylenirse “Yasak!” der.', 'Bilinen her kelime takımdaki herkese puan getirir.'],
  wavelength: ['Herkes aynı kategoriye gizlice bir cevap yazar.', 'Takım arkadaşlarınla aynı cevabı yazarsan puan alırsın.', 'Küçük yazım hataları sayılır; GM eşleşmeleri düzeltebilir.'],
  charades: ['Sırası gelen, telefonundaki filmi sözsüz anlatır.', 'Herkes yüksek sesle tahmin eder; takım yok.', 'Anlatan ilk bilenin adına dokunur: o kazanır, anlatan yarım puan alır.'],
  twotruths: ['Herkes telefonuna kendisi hakkında iki doğru, bir yalan yazar.', 'Cümleler karışık gösterilir; hangisinin yalan olduğunu seç.', 'Yalanı bulan puan alır; yazan, kandırdığı her kişi için yarım puan alır.'],
  whowrote: ['Herkes aynı soruya gizlice cevap yazar.', 'Cevaplar tek tek gösterilir; kimin yazdığını tahmin et.', 'Bilen puan alır; kimse bilemezse yazan alır.'],
};

export function HowTo({ game, open }: { game: GameId; open: boolean }) {
  return (
    <details class="card how" key={`${game}-${open}`} open={open}>
      <summary>❓ Nasıl oynanır{open ? `: ${GAME_NAMES[game]}` : ''}</summary>
      <ol>{HOW[game].map((line) => <li key={line}>{line}</li>)}</ol>
    </details>
  );
}
