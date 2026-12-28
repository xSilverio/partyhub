// "Beni Tanıyor musun?" soru tipi. Sorular data/questions.base.json içinde; hem kişiye hem tahmin edenlere aynı metin gösterilir.
export interface KnowQuestion {
  q: string;
  options: string[];
}
