// 12×12 pixel simgeler. Her harf bir renk, nokta boş.
export const COLORS: Record<string, string> = {
  k: '#1a1c4a', w: '#ffffff', l: '#c8d4ff', g: '#8a93b8', b: '#4da6ff', c: '#8ce8ff', t: '#2f9e8a',
  r: '#ff4d5e', d: '#b8283c', o: '#ff8a1e', y: '#ffd23d', e: '#3ee08a', p: '#c56bff', s: '#ffc9a0', n: '#a86b3c',
};

const art = (s: string) => s.trim().split(/\s+/);

export const ICONS = {
  cube: art(`
    ....kkkk.... ..kkccccKk.. kkccccccccKk kwkkccccKkbk kwwwkkkkbbbk kwccccbbbbbk
    kwccccbbbbbk kwccccbbbbbk kkcccckbbbkk ..kkcckbkk.. ....kkkk.... ............`),
  flake: art(`
    .....cc..... ..c..cc..c.. ...c.cc.c... ....cccc.... .cc..cc..cc. cccccwwccccc
    cccccwwccccc .cc..cc..cc. ....cccc.... ...c.cc.c... ..c..cc..c.. .....cc.....`),
  bottle: art(`
    .....kk..... ....kyyk.... .....kk..... ....keek.... ...keeeek... ..kewweetk..
    ..kewweetk.. ..krrrrrrk.. ..krrwwrrk.. ..kewweetk.. ..keeeettk.. ...kkkkkk...`),
  flame: art(`
    .....r...... .....rr..... ....rrr...r. .r..rrrr.rr. .rr.rrorrrr. .rrrroorrrr.
    rrrrooyorrrr rrroooyyoorr rrooyyyyoorr .rooywwyoor. .rroywwyorr. ..rrrrrrrr..`),
  hand: art(`
    ....kk...... .kk.kskkk... kssksksksk.. ksksksksksk. .kssssssssk. .kssssssssk.
    kkssssssssk. ksksssssssk. .kssssssssk. ..kssssssk.. ...kbbbbbk.. ...kkkkkkk..`),
  crown: art(`
    ............ .k...kk...k. kyk.kyyk.kyk kyykyyyykyyk kyyyyyyyyyyk kyyyryyryyyk
    kyyyyyyyyyyk kyoyyrryyoyk kyyyyyyyyyyk kooooooooook kkkkkkkkkkkk ............`),
  bat: art(`
    ............ ....p..p.... .pp.pppp.pp. pppppppppppp pppprpprpppp pppppppppppp
    p.pppwwppp.p ....pppp.... .....pp..... ............ ............ ............`),
  heart: art(`
    ............ .kkk....kkk. krrrk..krrrk krwwrkkrrrrk krwrrrrrrrrk krrrrrrrrrrk
    .krrrrrrrdk. ..krrrrrdk.. ...krrrdk... ....krdk.... .....kk..... ............`),
  bubble: art(`
    .kkkkkkkkkk. kwwwwwwwwwwk kwwwkkkkwwwk kwwkbwwbkwwk kwwwwwwbkwwk kwwwwwbkwwwk
    kwwwwbkwwwwk kwwwwwwwwwwk kwwwwbkwwwwk .kkwwkkkkkk. ..kwk....... ..kk........`),
  swords: art(`
    kk........kk kwk......kwk kwlk....klwk .kwlk..klwk. ..kwlkklwk.. ...kwllwk...
    ....kllk.... .ykkllllkky. ..ylkkkklly. ..nyk..kyn.. .nnk....knn. kk........kk`),
  star: art(`
    .....kk..... ....kyyk.... ....kyyk.... kkkkywyykkkk kyyywyyyyyyk .kyywyyyyyk.
    ..kyyyyyyk.. ..kyyyyyyk.. .kyyykkyyyk. .kyyk..kyyk. kyk......kyk kk........kk`),
  trophy: art(`
    .kkkkkkkkkk. kyywwyyyyyyk kykwwyyyykyk kykywyyyykyk .kkyyyyyykk. ...kyyyyk...
    ....kyyk.... ....kook.... ....kook.... ...kyyyyk... ..kyyyyyyk.. ..kkkkkkkk..`),
  moon: art(`
    ....kkkk.... ..kkrrrrkk.. .krrrrddrrk. .krrrrddrrk. krrddrrrrrrk krrddrrrrrrk
    krrrrrrdddrk krrrrrrdddrk .krrrrrrrrk. .krrddrrrrk. ..kkrrrrkk.. ....kkkk....`),
  tv: art(`
    ...k....k... ....k..k.... .....kk..... kkkkkkkkkkkk kggggggggggk kgbbbbbbbbgk
    kgbwwbbbbbgk kgbwbbbbbbgk kgbbbbbbbbgk kggggggggggk kkkkkkkkkkkk ..kk....kk..`),
  phone: art(`
    ...kkkkkk... ..kggggggk.. ..kbbbbbbk.. ..kbwwbbbk.. ..kbwbbbbk.. ..kbbbbbbk..
    ..kbbbbbbk.. ..kbbbbbbk.. ..kbbbbbbk.. ..kgggwggk.. ..kggggggk.. ...kkkkkk...`),
  laugh: art(`
    ...kkkkkk... .kkyyyyyykk. .kyyyyyyyyk. kykkyyyykkyk kkyykyykyykk kbyyyyyyyybk
    bbkkkkkkkkbb bbkwwwwwwkbb kykrrrrrrkyk .kykrrrrkyk. .kkykkkkykk. ...kkkkkk...`),
  clap: art(`
    ..y......y.. ...y....y... .....kk..... ...kkskkk... ..kssksksk.. .kssksksksk.
    .ksssksssssk ksksssssssk. kssssssssk.. .kssssssk... ..kbbbbk.... ...kkkk.....`),
  wow: art(`
    ...kkkkkk... .kkyyyyyykk. .kyyyyyyyyk. kyywkyywkyyk kyykkyykkyyk kyyyyyyyyyyk
    kyyyyyyyyyyk kyyyykkyyyyk kyyykrrkyyyk .kyykrrkyyk. .kkyykkyykk. ...kkkkkk...`),
  skull: art(`
    ...kkkkkk... ..kwwwwwwk.. .kwwwwwwwwk. kwwwwwwwwwwk kwkkkwwkkkwk kwkkkwwkkkwk
    kwwwwkkwwwwk .kwwwkkwwwk. ..kwwwwwwk.. ..kwkwkwkk.. ..kkkkkkkk.. ............`),
  rock: art(`
    ............ ............ ....kkkk.... ..kklllgkk.. .klwllgggggk .klllggggggk
    klllgggggkgk kllgggggkggk kgggggggggkk .kkkkkkkkkk. ............ ............`),
  paper: art(`
    .kkkkkkk.... .kwwwwwkk... .kwwwwwkwk.. .kwgggwkkkk. .kwwwwwwwwk. .kwggggggwk.
    .kwwwwwwwwk. .kwggggggwk. .kwwwwwwwwk. .kwgggggwwk. .kwwwwwwwwk. .kkkkkkkkkk.`),
  scissors: art(`
    kk........kk klk......klk .klk....klk. ..klk..klk.. ...klkklk... ....kllk....
    ....kllk.... .kkkk..kkkk. krrrk..krrrk krkrk..krkrk krrrk..krrrk .kkk....kkk.`),
  check: art(`
    ............ ..........kk .........kek ........keek .......keek. kk....keek..
    kek..keek... keekkeek.... .keeeek..... ..keek...... ...kk....... ............`),
  cross: art(`
    ............ .kk......kk. krrk....krrk .krrk..krrk. ..krrkkrrk.. ...krrrrk...
    ...krrrrk... ..krrkkrrk.. .krrk..krrk. krrk....krrk .kk......kk. ............`),
  speech: art(`
    ............ .kkkkkkkkkk. kwwwwwwwwwwk kwwwwwwwwwwk kwkkwkkwkkwk kwkkwkkwkkwk
    kwwwwwwwwwwk kwwwwwwwwwwk .kkkwwkkkkk. ....kwk..... ....kk...... ............`),
  note: art(`
    ....kkkkkkkk ....kcccccck ....kkkkkkck ....kk...kck ....kk...kck ....kk...kck
    ....kk...kck .kkkkk.kkkck kccckkkccckk kccckkkccck. .kkk...kkk.. ............`),
  coin: art(`
    ...kkkkkk... ..kyyyyyyk.. .kywwyyyyok. kywyykkyyyok kywykyyyyyok kyyykkkyyyok
    kyyyyyykyyok kyyykkkyyyok kyyyyyyyyook .kyyyyyyook. ..kooooook.. ...kkkkkk...`),
  dice: art(`
    .kkkkkkkkkk. kwwwwwwwwwwk kwkkwwwwkkwk kwkkwwwwkkwk kwwwwwwwwwwk kwwwwkkwwwwk
    kwwwwkkwwwwk kwwwwwwwwwwk kwkkwwwwkkwk klkkllllkklk kllllllllllk .kkkkkkkkkk.`),
  house: art(`
    .....kk..... ....krrk.... ...krrrrk... ..krrrrrrk.. .krrrrrrrrk. kkkkkkkkkkkk
    .kwwwwwwwwk. .kwccwwnnwk. .kwccwwnnwk. .kwwwwwnnwk. .kwwwwwnnwk. .kkkkkkkkkk.`),
  crane: art(`
    ....kk...... ...krrk..kkk ..krrrrkkyyk .krrrrrrkyyk kkkkkkkkkyyk .kwccwwkyyyy
    .kwccwwkkyyk .kkkkkkk.kk. .kwccwwk.... .kwccwwk.... .kwwwwwk.... .kkkkkkk....`),
  siren: art(`
    ............ .....kk..... ....krbk.... ...kkkkkk... ..kwcckcck.. ..kwcckcck..
    kkkkkkkkkkkk kwwwwwwwwwwk kybbbbbbbbyk kwwwwwwwwwwk kkggkkkkggkk ..kk....kk..`),
  lock: art(`
    ...kkkkkk... ..kllllllk.. ..klkkkklk.. ..klk..klk.. ..klk..klk.. .kkkkkkkkkk.
    .kyyyyyyyyk. .kyyykkyyyk. .kyyykkyyok. .kyyyykyyok. .kyooooooyk. .kkkkkkkkkk.`),
  bill: art(`
    .kkkkkkkkkk. .kwwwwwwwwk. .kwggggwwwk. .kwwwwwwwwk. .kwgggggrwk. .kwwwwwwwwk.
    .kwgggwwrwk. .kwwwwwwwwk. .kwkkkkkrwk. .kwwwwwwwwk. .kwkwkkwkwk. ..k.k..k.k..`),
  tree: art(`
    ....kkkk.... ..kkeeeekk.. .keeeeeettk. .keweeeeetk. keeeeeeeettk keeeeteeettk
    .keeteeettk. .kkttetttkk. ...kknnkk... ....knnk.... ....knnk.... ...kkkkkk...`),
  flag: art(`
    kk.......... knkkkkkkkkk. knwwkkwwkkwk knwwkkwwkkwk knkkwwkkwwkk knkkwwkkwwkk
    knwwkkwwkkwk knkkkkkkkkk. knk......... knk......... knk......... kkk.........`),
  skip: art(`
    ............ ............ kk....kk.... kckk..kckk.. kccckkkccckk kcccckkcccck
    kcccckkcccck kccckkkccckk kckk..kckk.. kk....kk.... ............ ............`),
  luck: art(`
    kkkkkkkkkkkk kyyyyyyyyyyk kyoyykkyyoyk kyyykwwkyyyk kyyykkwwkyyk kyyyykwwkyyk
    kyyyykwkyyyk kyyyyykyyyyk kyyyykwkyyyk kyoyyykyyoyk kooooooooook kkkkkkkkkkkk`),
};

export type IconName = keyof typeof ICONS;

/** Motoru ve ekranları değiştirmeden emoji yerine pixel simge. */
export const EMOJI_ICONS: Record<string, IconName> = {
  '🪨': 'rock', '📄': 'paper', '✂️': 'scissors', '🙅': 'cross', '✖️': 'cross', '✅': 'check', '👍': 'check',
  '⚔️': 'swords', '🙋': 'hand', '🗣️': 'speech', '🔥': 'flame', '🧊': 'cube',
  '💰': 'coin', '💸': 'coin', '🎲': 'dice', '🏠': 'house', '🏗️': 'crane', '🚓': 'siren', '🔒': 'lock', '🧾': 'bill', '🌳': 'tree', '👋': 'hand', '🏁': 'flag', '🤷': 'skip', '⏭️': 'skip', '❔': 'luck',
};
