// "Beni Tanıyor musun?" soru havuzu. Hem kişinin kendisine hem tahmin edenlere aynı metin gösterilir.
export interface KnowQuestion {
  q: string;
  options: [string, string, string, string];
}

const RAW: string[] = [
  'Piyangodan büyük ikramiye çıksa ilk ne yapar?|İşi/okulu bırakır|Dünya turuna çıkar|Ev alır|Kimseye söylemez',
  'Zombi istilasında rolü ne olur?|Ekibin lideri|İlk ısırılan|Erzak stokçusu|Zombilerle anlaşan',
  'Gece 3’te uyanıksa büyük ihtimalle ne yapıyordur?|Video izliyor|Atıştırıyor|Hayatı sorguluyor|Eski mesajları okuyor',
  'Asansörde kalsa ilk tepkisi ne olur?|Panikler|Uyur|Selfie çeker|Herkesi sakinleştirir',
  'Issız adaya tek bir şey götürse?|Telefon|Bıçak|Yastık|Sevdiği biri',
  'Karaokede hangi moddadır?|Mikrofonu bırakmaz|Sadece nakarata katılır|Alkışlayıp izler|Tuvalete kaçar',
  'Süper gücü ne olsun ister?|Uçmak|Görünmezlik|Zihin okumak|Zamanı durdurmak',
  'Hayalindeki tatil hangisi?|Deniz ve şezlong|Dağda kamp|Büyük şehir turu|Evde dizi maratonu',
  'Mesajlara nasıl cevap verir?|Saniyesinde|Saatler sonra|Cevapladığını sanar|Sesli mesaj atar',
  'Buluşmaya ne zaman gelir?|Erkenden|Tam vaktinde|“Yoldayım” der, evdedir|Hiç gelmeyebilir',
  'Buzdolabını açınca ilk neye uzanır?|Peynir|Tatlı|Dünden kalan yemek|Bakıp kapatır',
  'Bir günlüğüne ünlü olsa ne olurdu?|Şarkıcı|Oyuncu|Futbolcu|Fenomen',
  'Korku filminde ne yapar?|Gözünü kapatır|Karakterlere bağırır|Güler|Filmi yarıda bırakır',
  'En çok neye para harcar?|Yemek|Kıyafet|Teknoloji|Gezmek',
  'Sabah alarmı çalınca ne olur?|Hemen kalkar|5 kez erteler|Alarmı duymaz|Alarmdan önce uyanmıştır',
  'Sinirlenince ne yapar?|Susar|Lafını esirgemez|Yemek yer|Temizlik yapar',
  'Hangi evcil hayvan ona en çok benzer?|Kedi|Köpek|Papağan|Kaplumbağa',
  'Bir restoranda nasıl sipariş verir?|Hep aynısını|En son karar veren|Yanındakinin aynısını|Yeni bir şey dener',
  'Yolda eski sevgilisini görse?|Selam verir|Yolunu değiştirir|Telefona gömülür|Daha mutlu görünmeye çalışır',
  'Hangi konuda saatlerce konuşabilir?|Diziler ve filmler|Yemek|İlişkiler|Komplo teorileri',
  'Ev partisinde nerede bulunur?|Dans pistinde|Mutfakta|Müziğin başında|Köşede kediyle',
  'Bir günü telefonsuz geçirse?|Rahatlar|Delirir|Uyur|Fark etmez',
  'Hangi işte en kötü olurdu?|Sabah programı sunucusu|Muhasebeci|Cankurtaran|Aşçı',
  'Para vermeseler de ne yapardı?|Gezmek|Oyun oynamak|Yemek yapmak|Uyumak',
  'Yanlış mesajı yanlış kişiye atsa?|“Hacklendim” der|Hemen siler|Üstüne yatar|Ülkeyi terk eder',
  'Hediye beğenmezse ne yapar?|Belli eder|Çok beğenmiş gibi yapar|Başkasına hediye eder|Değiştirmeye gider',
  'Yemek yaparken hali nasıl?|Şef gibi|Tarifsiz yapamaz|Makarna uzmanı|Sipariş verir',
  'Tartışmada ne yapar?|Haklı çıkana kadar bırakmaz|Hemen özür diler|Konuyu şakaya vurur|Sessizce uzaklaşır',
  'Bir zaman makinesi bulsa?|Geçmişi düzeltir|Geleceğe bakar|Sayısal numaralarını alır|Dokunmaya korkar',
  'Telefonunda en çok ne vardır?|Selfie|Ekran görüntüsü|Yemek fotoğrafı|Okunmamış bildirim',
  'Hafta sonu planı iptal olunca?|Sevinir|Üzülür|Yeni plan kurar|Zaten unutmuştu',
  'Lunaparkta ilk nereye gider?|Hız treni|Çarpışan araba|Atış standı|Pamuk şekerci',
  'Yol tarifi sorulunca ne yapar?|Güvenle yanlış tarif eder|Haritayı açar|“Buralı değilim” der|Götürüp bırakır',
  'Hangi mevsim insanı?|Yaz|Kış|İlkbahar|Sonbahar',
  'Grup sohbetinde kimdir?|Her şeye yazan|Sadece okuyan|Sticker atan|Grubu sessize alan',
  'Bir sırrı ne kadar tutar?|Sonsuza kadar|Bir gün|Bir kişiye söyler|“Sır” olduğunu unutur',
  'Hasta olunca nasıldır?|Dünyanın sonu gelmiş gibi|Hiç belli etmez|İlgi bekler|İnternetten teşhis koyar',
  'Alışverişte nasıl biridir?|Listeye sadık|Ne görse alır|Saatlerce bakıp almaz|İndirim avcısı',
  'En dayanamadığı şey hangisi?|Geç kalınması|Ağız şapırdatma|Yavaş internet|Sorusuna cevap alamamak',
  'Bir yarışma programında ne olur?|Birinci|İlk elenen|Jüriyle kavga eden|Seyircinin sevgilisi',
  'Dans ederken nasıldır?|Pistin yıldızı|Sağa sola sallanır|Sadece halayda coşar|Asla dans etmez',
  'Uzun yolda ne yapar?|Uyur|DJ olur|Sürekli atıştırır|“Ne zaman varacağız” der',
  'Ona bir milyon takipçi gelse ne paylaşır?|Komik videolar|Yemek|Gezi|Hesabı kapatır',
  'Hangi konuda en inatçıdır?|Yemek tercihi|Yol bilgisi|Haklılığı|Uyku saati',
  'Gizli yeteneği hangisine yakın?|Taklit|Her yerde uyumak|Yemek kokusu almak|Bahane üretmek',
  'Beklenmedik bir misafir gelse?|Sevinir|Evde yokmuş gibi yapar|Hızla ortalığı toplar|Pijamayla karşılar',
  'Film seçerken ne olur?|Hemen seçer|Yarım saat fragman izler|“Fark etmez” deyip beğenmez|Film başlayınca uyur',
  'Dünyayı bir gün yönetse ilk yasağı ne olur?|Pazartesi|Trafik|Sabah erken kalkmak|Sesli konuşan telefonlar',
  'Kahve/çay ile arası nasıl?|Çaysız yaşayamaz|Kahve bağımlısı|İkisi de olur|İkisini de sevmez',
  'Bir hayalet görse ne yapar?|Kaçar|Sohbet eder|Videoya çeker|İnanmayıp uyumaya devam eder',
];

export const KNOW_QUESTIONS: KnowQuestion[] = RAW.map((line) => {
  const [q, ...options] = line.split('|');
  return { q: q!, options: options as KnowQuestion['options'] };
});
