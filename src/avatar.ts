// Karakter kütüphanesi. Karakter, her seçeneğin sıra numarasından oluşan kısa bir koddur ("0.2.1…").
// Sıra ve anlam sabittir: yeni değer listenin, yeni seçenek OPTIONS'ın SONUNA eklenir; eski kodlar böyle bozulmaz.
// Yalnızca veri: motor ve telefon da okur, çizim sprite.ts ile bust.ts'tedir.

export type Fringe = 'none' | 'bangs' | 'side' | 'sideR' | 'middle' | 'swept' | 'messy' | 'spiky' | 'slick' | 'wispy' | 'high' | 'bowl' | 'crop' | 'comma' | 'curtain' | 'emo' | 'peak';
export type Tie = 'pony' | 'highpony' | 'sidepony' | 'topbun' | 'lowbun' | 'messybun' | 'twintails' | 'twinbuns' | 'braid' | 'twinbraids' | 'mohawk' | 'halfup';
/** Saç modeli parçalardan kurulur; iki çizim de aynı tarifi okur. */
export interface HairStyle {
  kind?: 'bald' | 'buzz' | 'thin' | 'shadow';
  fringe: Fringe;
  tex: 'straight' | 'wavy' | 'curly' | 'dreads' | 'rows' | 'waves';
  /** Tepe hacmi 0–3. */
  top: number;
  /** Yanlar: 0 kazınmış, 1 kulak, 2 çene, 3 omuz. */
  sides: number;
  /** Arkadan dökülen boy: 0 yok, 1 ense, 2 omuz, 3 göğüs, 4 bel. */
  back: number;
  tie?: Tie;
  /** Kazınmış yanlarda degrade: 1 alçak, 3 yüksek. */
  fade?: 1 | 2 | 3;
  /** Tepenin biçimi: düz, önü kalkık, kabarık, ortası dik. */
  shape?: 'flat' | 'quiff' | 'pomp' | 'faux';
  /** Jiletle çekilmiş ayrım çizgisi. */
  line?: boolean;
  /** Açık tepenin üstüne taranmış teller. */
  comb?: boolean;
}
export type Face = 'oval' | 'round' | 'square' | 'heart' | 'long' | 'diamond' | 'pointed' | 'full';
export type Eyes = 'almond' | 'round' | 'big' | 'narrow' | 'upturned' | 'downturned' | 'sleepy' | 'lashes' | 'hooded' | 'small' | 'cross';
export type Brows = 'straight' | 'arched' | 'thick' | 'thin' | 'raised' | 'angry' | 'bushy' | 'short' | 'uni' | 'none';
export type Nose = 'small' | 'straight' | 'hooked' | 'wide' | 'snub' | 'long' | 'round' | 'pointed' | 'button' | 'clown' | 'pig';
export type Mouth = 'smile' | 'flat' | 'full' | 'thin' | 'grin' | 'smirk' | 'tiny' | 'serious' | 'wide' | 'tongue' | 'gap';
export type Mark = 'none' | 'freckles' | 'freckles2' | 'mole' | 'lipmole' | 'blush' | 'dimples' | 'scar' | 'wrinkles' | 'eyebags';
export type Makeup = 'none' | 'liner' | 'blue' | 'purple' | 'gold' | 'rose';
export type Beard = 'none' | 'stubble' | 'moustache' | 'thickstache' | 'handlebar' | 'goatee' | 'chin' | 'short' | 'full' | 'long' | 'strap' | 'burns' | 'vandyke';
export type Outfit =
  | 'tee' | 'striped' | 'longsleeve' | 'shirt' | 'plaid' | 'polo' | 'sweater' | 'turtleneck' | 'hoodie' | 'cardigan' | 'jacket' | 'leather' | 'denim'
  | 'suit' | 'vest' | 'overalls' | 'apron' | 'dress' | 'blouse' | 'tank' | 'jersey' | 'coat';
export type Bottom = 'pants' | 'jeans' | 'shorts' | 'skirt' | 'longskirt' | 'leggings' | 'joggers' | 'wide';
export type Shoes = 'boots' | 'sneakers' | 'loafers' | 'heels' | 'sandals' | 'highboots';
export type Glasses = 'none' | 'round' | 'square' | 'thick' | 'thin' | 'cat' | 'sun' | 'aviator' | 'half' | 'big' | 'heart' | 'monocle' | 'groucho';
export type Hat = 'none' | 'cap' | 'backcap' | 'beanie' | 'straw' | 'fedora' | 'cowboy' | 'scarf' | 'bandana' | 'crown' | 'headphones' | 'flowers' | 'tophat' | 'bucket' | 'band' | 'beret' | 'bow' | 'turban' | 'cone' | 'bunny' | 'horns';
export type Earring = 'none' | 'stud' | 'hoop' | 'pearl' | 'drop' | 'multi' | 'single';
export type Neck = 'none' | 'necklace' | 'chain' | 'bowtie' | 'tie' | 'scarf' | 'pearls' | 'pendant' | 'choker';
export type Prop = 'none' | 'cane' | 'backpack' | 'coffee' | 'phone' | 'book' | 'guitar' | 'cat' | 'flower' | 'ball';

/** Çizim pikseli: bacak, gövde boyu ve yarım genişlikler. */
export interface Body { leg: number; torso: number; shoulder: number; waist: number; hip: number; arm: number }

export interface Look {
  body: Body; height: number;
  skin: string; face: Face;
  eyes: Eyes; eyeColor: string; brows: Brows; nose: Nose; mouth: Mouth; lips: string | null; mark: Mark; makeup: Makeup;
  hair: HairStyle; hairColor: string; streak: string | null; beard: Beard; beardColor: string | null;
  outfit: Outfit; shirt: string; accent: string; bottom: Bottom; pants: string; shoes: Shoes; shoeColor: string;
  glasses: Glasses; glassColor: string; hat: Hat; hatColor: string; earring: Earring; neck: Neck; neckColor: string; prop: Prop;
}

export type Group = 'Yüz' | 'Göz' | 'Saç' | 'Vücut' | 'Giysi' | 'Ekstra';
export const GROUPS: { name: Group; icon: string }[] = [
  { name: 'Yüz', icon: '🙂' }, { name: 'Göz', icon: '👁️' }, { name: 'Saç', icon: '💇' }, { name: 'Vücut', icon: '🧍' }, { name: 'Giysi', icon: '👕' }, { name: 'Ekstra', icon: '👓' },
];
/** Saç modellerinin iki listesi. */
export type HairSet = 'Erkek' | 'Kadın';
/** `silly`: yalnızca en komik karakter modunda sunulan şaka parçası. `sets`: seçenek iki listeye ayrılıyorsa hangilerinde olduğu. */
export interface Value { name: string; swatch?: string; v: unknown; silly?: boolean; sets?: HairSet[] }
export interface Option { key: keyof Look; label: string; group: Group; values: Value[] }

const named = <T,>(list: [T, string][]): Value[] => list.map(([v, name]) => ({ v, name }));
const silly = <T,>(list: [T, string][]): Value[] => named(list).map((o) => ({ ...o, silly: true }));
const colors = (list: string[], first?: string): Value[] => [
  ...(first ? [{ v: null, name: first }] : []),
  ...list.map((c, i) => ({ v: c, name: `${i + 1}`, swatch: c })),
];

const SKINS = ['#ffe3cc', '#ffd2ac', '#fcc8a0', '#ffc292', '#f6b690', '#f2b284', '#e8a878', '#e09c6c', '#d48e60', '#c8845a', '#b8744c', '#a86440', '#985a3a', '#8c5434', '#74442c', '#66402c', '#543020', '#42261c'];
const HAIR_COLORS = [
  '#1c161e', '#2c2030', '#3a2820', '#4a2e20', '#5a3424', '#70442a', '#84482a', '#9c5c30', '#b4743c', '#c89048', '#dcaa50', '#f0c860', '#ece0b0', '#f6efdc',
  '#d4582c', '#b83c24', '#8c2830', '#8a8494', '#b4b0c0', '#d8d4e8', '#a44cbc', '#6c50c8', '#3c78d0', '#38a8c8', '#3f9a68', '#8cc84c', '#e85c90', '#f49ac0',
];
const EYES = ['#3a2216', '#6b3f22', '#8a5a2c', '#a86428', '#c08a34', '#6c7a34', '#2f8a50', '#3aa88c', '#2484c0', '#5cace0', '#5c6478', '#8c98a8', '#8438a8', '#c0384c'];
const CLOTHES = [
  '#cc3850', '#e0604c', '#f09a2c', '#f4cc3c', '#a8c83c', '#3f9a58', '#2c6c48', '#2cb4a4', '#48a0d8', '#2c6cb8', '#4a58c4', '#2c3468', '#8c50b8', '#5c2c70', '#ec7496', '#f4b0c4',
  '#a04038', '#8a5a34', '#c8a070', '#e8dcc0', '#f4f0f4', '#b0acb8', '#6c6878', '#2c2a38',
];
const PANTS = ['#3c5cac', '#2c3c70', '#6488bc', '#4a4870', '#2c2838', '#5c5a66', '#9a96a0', '#e8e4dc', '#c8a878', '#8a5a40', '#5a3c2c', '#5a7a48', '#3c5a3c', '#a83c50', '#6c4a90', '#d880a0', '#d89c3c', '#38888c'];
const SHOES = ['#7a4430', '#4c3024', '#2c2a34', '#f0ecf0', '#8c8894', '#c84038', '#3c6cb8', '#3f8a58', '#e8b43c', '#d86c94', '#7c4ca8', '#d8b088'];
const LIPS = ['#c86c68', '#d84c5c', '#b02038', '#7c2038', '#e8709c', '#c8508c', '#d88858', '#5c2c4c'];

const BODIES: [string, Body][] = [
  ['Orta', { leg: 8, torso: 8, shoulder: 5, waist: 4, hip: 4, arm: 2 }],
  ['İnce', { leg: 8, torso: 8, shoulder: 4, waist: 3, hip: 3, arm: 2 }],
  ['Kıvrımlı', { leg: 8, torso: 8, shoulder: 4, waist: 3, hip: 5, arm: 2 }],
  ['Geniş omuzlu', { leg: 8, torso: 9, shoulder: 6, waist: 4, hip: 4, arm: 2 }],
  ['Atletik', { leg: 9, torso: 8, shoulder: 5, waist: 3, hip: 4, arm: 2 }],
  ['Kaslı', { leg: 8, torso: 9, shoulder: 6, waist: 5, hip: 4, arm: 3 }],
  ['Tombul', { leg: 7, torso: 8, shoulder: 5, waist: 6, hip: 6, arm: 2 }],
  ['Tıknaz', { leg: 7, torso: 9, shoulder: 6, waist: 6, hip: 5, arm: 3 }],
  ['Göbekli', { leg: 7, torso: 9, shoulder: 5, waist: 7, hip: 5, arm: 2 }],
  ['İri', { leg: 8, torso: 9, shoulder: 7, waist: 7, hip: 6, arm: 3 }],
];

const style = (fringe: Fringe, tex: HairStyle['tex'], top: number, sides: number, back: number, tie?: Tie): HairStyle => ({ fringe, tex, top, sides, back, tie });
/** Yanları kazınmış, degradeli kesim. */
const cut = (fringe: Fringe, tex: HairStyle['tex'], top: number, fade: 1 | 2 | 3, more: Partial<HairStyle> = {}): HairStyle => ({ fringe, tex, top, sides: 0, back: 0, fade, ...more });
/** Son sütun: hangi listede çıkar (E erkek, K kadın); ikisine de uyan iki listede görünür. */
const HAIRS: [HairStyle, string, 'E' | 'K' | 'EK'][] = [
  [style('messy', 'straight', 2, 1, 1), 'Dağınık kısa', 'E'],
  [style('side', 'straight', 1, 1, 0), 'Yandan ayrık', 'E'],
  [style('sideR', 'straight', 1, 1, 0), 'Sağdan ayrık', 'E'],
  [style('slick', 'straight', 1, 1, 1), 'Geriye taranmış', 'E'],
  [style('spiky', 'straight', 3, 1, 0), 'Diken diken', 'E'],
  [style('bangs', 'straight', 1, 1, 1), 'Kısa kâküllü', 'EK'],
  [style('swept', 'straight', 2, 0, 0), 'Yanları kazınmış', 'EK'],
  [{ ...style('high', 'straight', 0, 0, 0), kind: 'buzz' }, 'Üç numara', 'EK'],
  [{ ...style('none', 'straight', 0, 0, 0), kind: 'bald' }, 'Kel', 'EK'],
  [{ ...style('none', 'straight', 0, 1, 0), kind: 'thin' }, 'Tepesi açık', 'E'],
  [style('high', 'straight', 1, 1, 0), 'Alnı açık', 'E'],
  [style('none', 'straight', 3, 0, 0, 'mohawk'), 'Mohikan', 'EK'],
  [style('bowl', 'straight', 1, 1, 0), 'Kâse kesim', 'EK'],
  [style('messy', 'wavy', 2, 1, 1), 'Kısa dalgalı', 'EK'],
  [style('messy', 'curly', 2, 1, 1), 'Kısa kıvırcık', 'EK'],
  [style('high', 'curly', 3, 1, 1), 'Afro', 'EK'],
  [style('curtain', 'straight', 1, 2, 1), 'Perçemli orta boy', 'E'],
  [style('swept', 'straight', 2, 1, 1), 'Piksi', 'K'],
  [style('messy', 'straight', 2, 1, 2), 'Kurt kesimi', 'EK'],
  [style('middle', 'straight', 1, 2, 1), 'Küt', 'K'],
  [style('bangs', 'straight', 1, 2, 1), 'Kâküllü küt', 'K'],
  [style('side', 'wavy', 2, 2, 1), 'Dalgalı küt', 'K'],
  [style('middle', 'straight', 1, 3, 2), 'Omuz hizası düz', 'EK'],
  [style('side', 'wavy', 2, 3, 2), 'Omuz hizası dalgalı', 'EK'],
  [style('messy', 'curly', 3, 2, 2), 'Omuz hizası kıvırcık', 'EK'],
  [style('middle', 'straight', 1, 3, 3), 'Uzun düz, ortadan', 'EK'],
  [style('side', 'straight', 1, 3, 3), 'Uzun düz, yandan', 'K'],
  [style('bangs', 'straight', 1, 3, 3), 'Uzun kâküllü', 'K'],
  [style('side', 'wavy', 2, 3, 3), 'Uzun dalgalı', 'EK'],
  [style('messy', 'curly', 3, 3, 3), 'Uzun kıvırcık', 'EK'],
  [style('middle', 'straight', 1, 3, 4), 'Bele kadar düz', 'K'],
  [style('wispy', 'wavy', 2, 3, 4), 'Bele kadar dalgalı', 'K'],
  [style('swept', 'straight', 1, 1, 0, 'pony'), 'At kuyruğu', 'EK'],
  [style('slick', 'straight', 1, 1, 0, 'highpony'), 'Yüksek at kuyruğu', 'K'],
  [style('side', 'straight', 1, 1, 0, 'sidepony'), 'Yandan at kuyruğu', 'K'],
  [style('bangs', 'straight', 1, 1, 0, 'pony'), 'Kâküllü at kuyruğu', 'K'],
  [style('wispy', 'curly', 2, 1, 0, 'highpony'), 'Kıvırcık at kuyruğu', 'K'],
  [style('slick', 'straight', 1, 1, 0, 'topbun'), 'Tepe topuzu', 'EK'],
  [style('middle', 'straight', 1, 1, 0, 'lowbun'), 'Ense topuzu', 'EK'],
  [style('wispy', 'wavy', 2, 1, 0, 'messybun'), 'Dağınık topuz', 'EK'],
  [style('swept', 'straight', 1, 0, 0, 'topbun'), 'Kazınmış yan, topuz', 'EK'],
  [style('bangs', 'straight', 1, 1, 0, 'twinbuns'), 'İki topuz', 'K'],
  [style('bangs', 'straight', 1, 1, 0, 'twintails'), 'İki kuyruk', 'K'],
  [style('side', 'straight', 1, 1, 0, 'braid'), 'Yan örgü', 'K'],
  [style('middle', 'straight', 1, 1, 0, 'twinbraids'), 'İki örgü', 'K'],
  [style('middle', 'straight', 1, 3, 3, 'halfup'), 'Yarım toplu', 'EK'],
  [style('middle', 'dreads', 2, 3, 2), 'Rasta', 'EK'],
  [style('slick', 'dreads', 2, 1, 0, 'topbun'), 'Rasta topuz', 'EK'],
  [cut('high', 'straight', 1, 2), 'Amerikan tıraşı', 'E'],
  [cut('crop', 'straight', 1, 2), 'Fransız kesim', 'E'],
  [cut('crop', 'curly', 2, 3), 'Fransız kesim, kıvırcık', 'E'],
  [cut('side', 'straight', 1, 1, { line: true }), 'Yana taranmış, çizgili', 'E'],
  [cut('side', 'straight', 2, 2), 'Yana taranmış, degrade', 'E'],
  [cut('slick', 'straight', 2, 2), 'Geriye taranmış, degrade', 'E'],
  [style('slick', 'straight', 1, 1, 2), 'Geriye taranmış, uzun', 'E'],
  [style('slick', 'wavy', 2, 1, 1), 'Geriye taranmış, dalgalı', 'E'],
  [cut('slick', 'straight', 1, 2, { shape: 'pomp' }), 'Pompadur', 'E'],
  [{ ...style('slick', 'straight', 1, 1, 1), shape: 'pomp' }, 'Rockçı', 'E'],
  [cut('high', 'straight', 1, 2, { shape: 'quiff' }), 'Önü kalkık', 'E'],
  [{ ...style('high', 'wavy', 1, 1, 0), shape: 'quiff' }, 'Önü kalkık, dalgalı', 'E'],
  [cut('messy', 'straight', 2, 2), 'Dağınık, degrade', 'E'],
  [cut('spiky', 'straight', 2, 3), 'Dikenli, degrade', 'E'],
  [cut('high', 'straight', 1, 3, { shape: 'flat' }), 'Alabros', 'E'],
  [cut('high', 'curly', 3, 2, { shape: 'flat' }), 'Düz tepe', 'E'],
  [cut('high', 'straight', 1, 1, { shape: 'faux' }), 'Yalancı mohikan', 'E'],
  [cut('high', 'curly', 2, 3, { shape: 'faux' }), 'Kıvırcık mohikan', 'E'],
  [cut('messy', 'curly', 2, 2), 'Kıvırcık, degrade', 'E'],
  [cut('bangs', 'curly', 3, 3), 'Kıvırcık perçem', 'E'],
  [cut('high', 'curly', 3, 1), 'Afro, degrade', 'E'],
  [style('high', 'curly', 1, 1, 0), 'Kısa afro', 'EK'],
  [cut('messy', 'wavy', 2, 1), 'Dalgalı, degrade', 'E'],
  [style('comma', 'straight', 2, 1, 0), 'Virgül perçem', 'E'],
  [cut('curtain', 'straight', 2, 1), 'Perde perçem', 'E'],
  [style('emo', 'straight', 2, 1, 1), 'Göze düşen perçem', 'EK'],
  [style('swept', 'wavy', 2, 2, 1), 'Dökümlü orta boy', 'EK'],
  [style('curtain', 'curly', 2, 2, 1), 'Kıvırcık orta boy', 'EK'],
  [cut('messy', 'straight', 2, 1, { back: 2 }), 'Aslan yelesi', 'E'],
  [cut('messy', 'curly', 2, 1, { back: 2 }), 'Kıvırcık aslan yelesi', 'E'],
  [{ ...style('high', 'straight', 0, 0, 0), kind: 'shadow' }, 'Sıfır tıraş', 'E'],
  [{ ...style('high', 'straight', 0, 0, 0), kind: 'buzz', fade: 3 }, 'Asker tıraşı', 'E'],
  [{ ...style('high', 'waves', 0, 0, 0), kind: 'buzz', fade: 2 }, '360 dalga', 'E'],
  [style('slick', 'rows', 1, 1, 2), 'Sıkı örgü', 'EK'],
  [cut('slick', 'rows', 1, 2), 'Sıkı örgü, degrade', 'E'],
  [style('messy', 'dreads', 2, 1, 0), 'Kısa rasta', 'EK'],
  [cut('spiky', 'dreads', 2, 3), 'Kısa rasta, degrade', 'E'],
  [style('peak', 'straight', 1, 1, 0), 'Önden açılmış', 'E'],
  [{ ...style('peak', 'straight', 0, 0, 0), kind: 'buzz' }, 'Önden açılmış, kısa', 'E'],
  [{ ...style('none', 'straight', 0, 1, 0), kind: 'thin', comb: true }, 'Yandan kapatılmış', 'E'],
  [{ ...style('none', 'wavy', 0, 2, 1), kind: 'thin' }, 'Tepesi açık, uzun', 'E'],
  [cut('slick', 'straight', 1, 2, { tie: 'braid' }), 'Viking örgüsü', 'E'],
];

/** Kodun sırası bu listedir. */
export const OPTIONS: Option[] = [
  { key: 'skin', label: 'Ten', group: 'Yüz', values: [...colors(SKINS), ...['#7cc85c', '#5cace8', '#b07ce0', '#f484b4'].map((c, i) => ({ v: c, name: ['Yeşil', 'Mavi', 'Mor', 'Pembe'][i]!, swatch: c, silly: true }))] },
  { key: 'face', label: 'Yüz şekli', group: 'Yüz', values: named<Face>([['oval', 'Oval'], ['round', 'Yuvarlak'], ['square', 'Köşeli'], ['heart', 'Kalp'], ['long', 'Uzun'], ['diamond', 'Elmas'], ['pointed', 'Sivri çene'], ['full', 'Dolgun']]) },
  { key: 'nose', label: 'Burun', group: 'Yüz', values: named<Nose>([['small', 'Küçük'], ['straight', 'Düz'], ['hooked', 'Kemerli'], ['wide', 'Geniş'], ['snub', 'Kalkık'], ['long', 'Uzun'], ['round', 'Yuvarlak'], ['pointed', 'Sivri'], ['button', 'Düğme']]).concat(silly<Nose>([['clown', 'Palyaço'], ['pig', 'Domuzcuk']])) },
  { key: 'mouth', label: 'Ağız', group: 'Yüz', values: named<Mouth>([['smile', 'Gülümseyen'], ['flat', 'Düz'], ['full', 'Dolgun'], ['thin', 'İnce'], ['grin', 'Dişlerini gösteren'], ['smirk', 'Yandan gülen'], ['tiny', 'Küçük'], ['serious', 'Ciddi'], ['wide', 'Geniş']]).concat(silly<Mouth>([['tongue', 'Dil çıkaran'], ['gap', 'Eksik dişli']])) },
  { key: 'lips', label: 'Dudak rengi', group: 'Yüz', values: colors(LIPS, 'Doğal') },
  { key: 'mark', label: 'Yüz detayı', group: 'Yüz', values: named<Mark>([['none', 'Yok'], ['freckles', 'Çil'], ['freckles2', 'Bol çil'], ['mole', 'Yanakta ben'], ['lipmole', 'Dudak üstünde ben'], ['blush', 'Al yanak'], ['dimples', 'Gamze'], ['scar', 'Yara izi'], ['wrinkles', 'Kırışık'], ['eyebags', 'Göz altı']]) },
  { key: 'eyes', label: 'Göz şekli', group: 'Göz', values: named<Eyes>([['almond', 'Badem'], ['round', 'Yuvarlak'], ['big', 'İri'], ['narrow', 'Kısık'], ['upturned', 'Çekik'], ['downturned', 'Düşük'], ['sleepy', 'Uykulu'], ['lashes', 'Uzun kirpikli'], ['hooded', 'Derin'], ['small', 'Küçük']]).concat(silly<Eyes>([['cross', 'Şaşı']])) },
  { key: 'eyeColor', label: 'Göz rengi', group: 'Göz', values: colors(EYES) },
  { key: 'brows', label: 'Kaş', group: 'Göz', values: named<Brows>([['straight', 'Düz'], ['arched', 'Kavisli'], ['thick', 'Kalın'], ['thin', 'İnce'], ['raised', 'Kalkık'], ['angry', 'Çatık'], ['bushy', 'Gür'], ['short', 'Kısa'], ['uni', 'Birleşik'], ['none', 'Yok']]) },
  { key: 'makeup', label: 'Göz makyajı', group: 'Göz', values: named<Makeup>([['none', 'Yok'], ['liner', 'Göz kalemi'], ['blue', 'Mavi far'], ['purple', 'Mor far'], ['gold', 'Altın far'], ['rose', 'Pembe far']]) },
  { key: 'hair', label: 'Saç modeli', group: 'Saç', values: HAIRS.map(([v, name, sets]) => ({ v, name, sets: [...sets].map((c) => (c === 'E' ? 'Erkek' : 'Kadın')) })) },
  { key: 'hairColor', label: 'Saç rengi', group: 'Saç', values: colors(HAIR_COLORS) },
  { key: 'streak', label: 'Röfle', group: 'Saç', values: colors(['#f6e0a0', '#c89048', '#d4582c', '#c0304c', '#f49ac0', '#a44cbc', '#3c78d0', '#38c0c8', '#8cc84c', '#e8e4f0', '#2c2030'], 'Yok') },
  { key: 'beard', label: 'Sakal ve bıyık', group: 'Saç', values: named<Beard>([['none', 'Yok'], ['stubble', 'Kirli sakal'], ['moustache', 'Bıyık'], ['thickstache', 'Kalın bıyık'], ['handlebar', 'Pala bıyık'], ['goatee', 'Keçi sakalı'], ['chin', 'Çene sakalı'], ['short', 'Kısa sakal'], ['full', 'Dolgun sakal'], ['long', 'Uzun sakal'], ['strap', 'Şerit sakal'], ['burns', 'Favori'], ['vandyke', 'Bıyık ve keçi sakalı']]) },
  { key: 'beardColor', label: 'Sakal rengi', group: 'Saç', values: colors(HAIR_COLORS.slice(0, 20), 'Saçla aynı') },
  { key: 'body', label: 'Yapı', group: 'Vücut', values: BODIES.map(([name, v]) => ({ name, v })) },
  { key: 'height', label: 'Boy', group: 'Vücut', values: named<number>([[0, 'Orta'], [-1, 'Kısa'], [1, 'Uzun'], [-2, 'Çok kısa'], [2, 'Çok uzun']]) },
  { key: 'outfit', label: 'Üst', group: 'Giysi', values: named<Outfit>([
    ['tee', 'Tişört'], ['striped', 'Çizgili tişört'], ['longsleeve', 'Uzun kollu'], ['shirt', 'Gömlek'], ['plaid', 'Ekose gömlek'], ['polo', 'Polo yaka'], ['sweater', 'Desenli kazak'], ['turtleneck', 'Boğazlı kazak'],
    ['hoodie', 'Kapüşonlu'], ['cardigan', 'Hırka'], ['jacket', 'Ceket'], ['leather', 'Deri ceket'], ['denim', 'Kot ceket'], ['suit', 'Takım elbise'], ['vest', 'Yelek'], ['overalls', 'Askılı tulum'], ['apron', 'Önlük'],
    ['dress', 'Elbise'], ['blouse', 'Bluz'], ['tank', 'Atlet'], ['jersey', 'Forma'], ['coat', 'Palto']]) },
  { key: 'shirt', label: 'Üst rengi', group: 'Giysi', values: colors(CLOTHES) },
  { key: 'accent', label: 'İkinci renk', group: 'Giysi', values: colors(CLOTHES) },
  { key: 'bottom', label: 'Alt', group: 'Giysi', values: named<Bottom>([['pants', 'Pantolon'], ['jeans', 'Kot'], ['shorts', 'Şort'], ['skirt', 'Etek'], ['longskirt', 'Uzun etek'], ['leggings', 'Tayt'], ['joggers', 'Eşofman'], ['wide', 'Bol paça']]) },
  { key: 'pants', label: 'Alt rengi', group: 'Giysi', values: colors(PANTS) },
  { key: 'shoes', label: 'Ayakkabı', group: 'Giysi', values: named<Shoes>([['boots', 'Bot'], ['sneakers', 'Spor ayakkabı'], ['loafers', 'Makosen'], ['heels', 'Topuklu'], ['sandals', 'Sandalet'], ['highboots', 'Çizme']]) },
  { key: 'shoeColor', label: 'Ayakkabı rengi', group: 'Giysi', values: colors(SHOES) },
  { key: 'glasses', label: 'Gözlük', group: 'Ekstra', values: named<Glasses>([['none', 'Yok'], ['round', 'Yuvarlak'], ['square', 'Köşeli'], ['thick', 'Kalın çerçeve'], ['thin', 'İnce çerçeve'], ['cat', 'Kedi gözü'], ['sun', 'Güneş gözlüğü'], ['aviator', 'Damla güneş gözlüğü'], ['half', 'Yarım çerçeve'], ['big', 'Büyük çerçeve'], ['heart', 'Kalpli'], ['monocle', 'Tek gözlük']]).concat(silly<Glasses>([['groucho', 'Bıyıklı maske']])) },
  { key: 'glassColor', label: 'Çerçeve rengi', group: 'Ekstra', values: colors(['#2c2a38', '#6a4028', '#c89c3c', '#a8a8b8', '#566ab0', '#c0384c', '#3f8a58', '#e88cb0', '#f0ecf0']) },
  { key: 'hat', label: 'Başlık', group: 'Ekstra', values: named<Hat>([['none', 'Yok'], ['cap', 'Kep'], ['backcap', 'Ters kep'], ['beanie', 'Bere'], ['straw', 'Hasır şapka'], ['fedora', 'Fötr'], ['cowboy', 'Kovboy şapkası'], ['scarf', 'Başörtüsü'], ['bandana', 'Bandana'], ['crown', 'Taç'], ['headphones', 'Kulaklık'], ['flowers', 'Çiçek tacı'], ['tophat', 'Silindir şapka'], ['bucket', 'Balıkçı şapkası'], ['band', 'Saç bandı'], ['beret', 'Ressam beresi'], ['bow', 'Kurdele'], ['turban', 'Bone']]).concat(silly<Hat>([['cone', 'Trafik konisi'], ['bunny', 'Tavşan kulağı'], ['horns', 'Boynuz']])) },
  { key: 'hatColor', label: 'Başlık rengi', group: 'Ekstra', values: colors(CLOTHES) },
  { key: 'earring', label: 'Küpe', group: 'Ekstra', values: named<Earring>([['none', 'Yok'], ['stud', 'Tek taş'], ['hoop', 'Halka'], ['pearl', 'İnci'], ['drop', 'Sallantılı'], ['multi', 'Üçlü'], ['single', 'Tek kulak']]) },
  { key: 'neck', label: 'Boyun', group: 'Ekstra', values: named<Neck>([['none', 'Yok'], ['necklace', 'İnce kolye'], ['chain', 'Kalın zincir'], ['bowtie', 'Papyon'], ['tie', 'Kravat'], ['scarf', 'Atkı'], ['pearls', 'İnci kolye'], ['pendant', 'Uçlu kolye'], ['choker', 'Tasma kolye']]) },
  { key: 'neckColor', label: 'Boyun rengi', group: 'Ekstra', values: colors(CLOTHES) },
  { key: 'prop', label: 'Yanında', group: 'Ekstra', values: named<Prop>([['none', 'Yok'], ['cane', 'Baston'], ['backpack', 'Sırt çantası'], ['coffee', 'Kahve'], ['phone', 'Telefon'], ['book', 'Kitap'], ['guitar', 'Gitar'], ['cat', 'Kedi'], ['flower', 'Çiçek'], ['ball', 'Top']]) },
];

const at = (key: keyof Look) => OPTIONS.findIndex((o) => o.key === key);
const pick = (key: keyof Look, name: string) => Math.max(0, OPTIONS[at(key)]!.values.findIndex((v) => v.name === name));
const nearest = (key: keyof Look, hex: string) => Math.max(0, OPTIONS[at(key)]!.values.findIndex((v) => v.swatch === hex));

/** Rastgele karakterde her aksesuar birden çıkmasın diye "Yok" ağırlığı. */
const RARE: Partial<Record<keyof Look, number>> = { lips: 0.75, mark: 0.6, makeup: 0.85, streak: 0.85, beard: 0.6, beardColor: 0.95, glasses: 0.65, hat: 0.7, earring: 0.6, neck: 0.7, prop: 0.75, height: 0.5 };
/** `joke`: şaka parçaları da çıkabilir, hatta sık çıkar. `set`: saç yalnızca bu listeden seçilir, sakal ve makyaj ona uyar. */
export const randomAvatar = (rng: () => number = Math.random, joke = false, set?: HairSet) =>
  OPTIONS.map((o) => {
    const fun = o.values.flatMap((v, i) => (v.silly ? i : []));
    if (joke && fun.length && rng() < 0.45) return fun[Math.floor(rng() * fun.length)]!;
    if (!joke && (set === 'Kadın' ? o.key === 'beard' : set === 'Erkek' && (o.key === 'lips' || o.key === 'makeup'))) return 0;
    if (RARE[o.key] && rng() < RARE[o.key]! * (joke ? 0.5 : 1)) return 0;
    const plain = o.values.flatMap((v, i) => (v.silly || (set && v.sets && !v.sets.includes(set)) ? [] : i));
    return plain[Math.floor(rng() * plain.length)]!;
  });
export const encodeAvatar = (picks: number[]) => picks.join('.');

/** Dokuz seçenekli ilk sürümün kodları: aynı kişiye en yakın yeni seçimler. */
function fromOld(old: number[]): number[] | null {
  const [body, skin, hair, hairColor, eyes, outfit, color, pants, extra] = old as [number, number, number, number, number, number, number, number, number];
  const LIMITS = [6, 8, 10, 11, 6, 6, 11, 7, 6];
  if (old.some((v, i) => v >= LIMITS[i]!)) return null;
  const out = OPTIONS.map(() => 0);
  const set = (key: keyof Look, value: number) => (out[at(key)] = value);
  set('body', pick('body', ['İnce', 'Kıvrımlı', 'Geniş omuzlu', 'Orta', 'Tombul', 'Tıknaz'][body]!));
  set('height', pick('height', ['Uzun', 'Orta', 'Uzun', 'Çok kısa', 'Kısa', 'Orta'][body]!));
  set('skin', nearest('skin', ['#ffd2ac', '#ffc292', '#f2b284', '#e09c6c', '#c8845a', '#b8744c', '#8c5434', '#66402c'][skin]!));
  set('hair', pick('hair', ['Dağınık kısa', 'Uzun dalgalı', 'Küt', 'At kuyruğu', 'Tepe topuzu', 'Kısa kıvırcık', 'Üç numara', 'Kel', 'Tepesi açık', 'Dağınık kısa'][hair]!));
  if (hair === 8) set('beard', pick('beard', 'Dolgun sakal'));
  if (hair === 9) set('hat', pick('hat', 'Kep'));
  set('hairColor', nearest('hairColor', ['#2c2030', '#5a3424', '#84482a', '#d4582c', '#f0c860', '#ece0b0', '#d8d4e8', '#a44cbc', '#3c78d0', '#e85c90', '#3f9a68'][hairColor]!));
  set('eyeColor', nearest('eyeColor', ['#6b3f22', '#a86428', '#2f8a50', '#2484c0', '#5c6478', '#8438a8'][eyes]!));
  set('outfit', pick('outfit', ['Kapüşonlu', 'Hırka', 'Ceket', 'Askılı tulum', 'Önlük', 'Yelek'][outfit]!));
  const shirt = nearest('shirt', ['#cc3850', '#f09a2c', '#f4cc3c', '#3f9a58', '#2cb4a4', '#48a0d8', '#4a58c4', '#8c50b8', '#ec7496', '#f4f0f4', '#2c2a38'][color]!);
  set('shirt', shirt);
  set('hatColor', shirt);
  set('accent', nearest('accent', '#f4f0f4'));
  set('pants', nearest('pants', ['#3c5cac', '#4a4870', '#2c2838', '#8a5a40', '#6c4a90', '#5a7a48', '#a83c50'][pants]!));
  if (extra === 1) set('glasses', pick('glasses', 'Yuvarlak'));
  if (extra === 2) set('mark', pick('mark', 'Çil'));
  if (extra === 3) set('earring', pick('earring', 'Halka'));
  if (extra === 4 && hair !== 8) set('beard', pick('beard', 'Kirli sakal'));
  if (extra === 5) set('prop', pick('prop', 'Baston'));
  return out;
}

export function decodeAvatar(code: string | undefined): number[] | null {
  const picks = /^\d{1,2}(\.\d{1,2})*$/.test(code ?? '') ? code!.split('.').map(Number) : [];
  if (picks.length === 9) return fromOld(picks);
  // Sonradan eklenen seçenekler eski kodlarda ilk değeri alır.
  if (picks.length < 32 || picks.length > OPTIONS.length) return null;
  const full = OPTIONS.map((_, i) => picks[i] ?? 0);
  return full.every((v, i) => v < OPTIONS[i]!.values.length) ? full : null;
}
export const isAvatar = (code: string) => !!decodeAvatar(code);

const made = new Map<string, Look>();
export function lookOf(code: string | undefined): Look | null {
  if (!code) return null;
  const known = made.get(code);
  if (known) return known;
  const picks = decodeAvatar(code);
  if (!picks) return null;
  const look = Object.fromEntries(OPTIONS.map((o, i) => [o.key, o.values[picks[i]!]!.v])) as unknown as Look;
  if (made.size > 200) made.clear();
  made.set(code, look);
  return look;
}

/** Seçenek adlarıyla karakter kurar (açılış sahnelerinin oyuncuları). */
export const codeFrom = (names: Partial<Record<keyof Look, string>>) =>
  encodeAvatar(OPTIONS.map((o) => (names[o.key] === undefined ? 0 : Math.max(0, o.values.findIndex((v) => v.name === names[o.key] || v.swatch === names[o.key])))));
