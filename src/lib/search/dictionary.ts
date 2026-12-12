/**
 * How customers name things (French, Darija in Latin and Arabic script, English loanwords) mapped to the
 * words the catalog uses. Written naturally; keys and values are normalised when the module loads.
 * Several values = alternatives (any of them may match). Multi-word keys replace the whole phrase.
 */
import { contentTokens } from "./normalize";

const RAW: Record<string, string[]> = {
  // Froid
  frigo: ["réfrigérateur"],
  frigidaire: ["réfrigérateur"],
  "ثلاجة": ["réfrigérateur"],
  tlaja: ["réfrigérateur"],
  tallaja: ["réfrigérateur"],
  thlaja: ["réfrigérateur"],
  tellaja: ["réfrigérateur"],
  fridge: ["réfrigérateur"],
  frizer: ["congélateur"],
  // Lavage
  "machine à laver": ["lave-linge"],
  "machine laver": ["lave-linge"],
  "machine à linge": ["lave-linge"],
  machina: ["lave-linge"],
  "غسالة": ["lave-linge"],
  ghassala: ["lave-linge"],
  "machine à vaisselle": ["lave-vaisselle"],
  "غسالة الصحون": ["lave-vaisselle"],
  "washing machine": ["lave-linge"],
  dishwasher: ["lave-vaisselle"],
  // Cuisson et petit électroménager
  "air fryer": ["friteuse sans huile"],
  airfryer: ["friteuse sans huile"],
  "قلاية": ["friteuse"],
  "قلاية بدون زيت": ["friteuse sans huile"],
  "micro onde": ["micro-ondes"],
  microonde: ["micro-ondes"],
  microwave: ["micro-ondes"],
  "ميكروويف": ["micro-ondes"],
  "فرن": ["four"],
  forn: ["four"],
  oven: ["four"],
  "machine à café": ["machine espresso", "café"],
  cafetiere: ["machine espresso", "café"],
  "مكنسة": ["aspirateur"],
  mknsa: ["aspirateur"],
  vacuum: ["aspirateur"],
  // Salle de bain
  mraya: ["miroir"],
  mrayat: ["miroir"],
  "مراية": ["miroir"],
  "مرآة": ["miroir"],
  glace: ["miroir"],
  mirror: ["miroir"],
  jacuzzi: ["balnéo", "spa"],
  jakuzi: ["balnéo", "spa"],
  "جاكوزي": ["balnéo", "spa"],
  spa: ["balnéo", "spa"],
  robinet: ["mitigeur", "robinetterie"],
  robini: ["mitigeur", "robinetterie"],
  "صنبور": ["mitigeur", "robinetterie"],
  "بانيو": ["baignoire"],
  banio: ["baignoire"],
  "رشاشة": ["douche"],
  dosh: ["douche"],
  "سخان": ["chauffe-eau"],
  sakhan: ["chauffe-eau"],
  chaudiere: ["chauffe-eau"],
  toilette: ["wc"],
  toilettes: ["wc"],
  // Maison et déco
  "زربية": ["tapis"],
  zerbia: ["tapis"],
  zarbiya: ["tapis"],
  "مخدة": ["coussin"],
  mkhadda: ["coussin"],
  "ستارة": ["rideau", "voilage"],
  sitara: ["rideau", "voilage"],
  rideau: ["rideau", "voilage"],
  "ثريا": ["suspension", "lustre"],
  tria: ["suspension", "lustre"],
  lustre: ["suspension", "lustre"],
  lampe: ["lampe", "lampadaire", "applique", "suspension"],
  "ضو": ["lampe", "luminaire"],
  "كرسي": ["chaise", "fauteuil"],
  "طبلة": ["table"],
  tabla: ["table"],
  // Jardin
  "شواية": ["barbecue"],
  chwaya: ["barbecue"],
  bbq: ["barbecue"],
  "مظلة": ["parasol"],
  mdalla: ["parasol"],
  gazon: ["gazon"],
  // Bricolage
  drill: ["perceuse"],
  "ثقابة": ["perceuse"],
  tqaba: ["perceuse"],
  "صباغة": ["peinture"],
  sbagha: ["peinture"],
  "سلم": ["escabeau"],
  sellum: ["escabeau"],
  "مكيف": ["climatiseur"],
  clim: ["climatiseur"],
};

/** Keys and values as content tokens joined by spaces ("machine à laver" → "machine laver"). */
const key = (s: string) => contentTokens(s).join(" ");

export const DICTIONARY: ReadonlyMap<string, string[]> = new Map(
  Object.entries(RAW).map(([k, v]) => [key(k), v.map(key)]),
);

/** Single-word keys, for typo-tolerant lookup ("jacuzi" → "jacuzzi"). */
export const SINGLE_WORD_KEYS = [...DICTIONARY.keys()].filter((k) => !k.includes(" "));

/** Keys sorted longest first, so "غسالة الصحون" wins over "غسالة". */
export const KEYS_BY_LENGTH = [...DICTIONARY.keys()].sort((a, b) => b.length - a.length);
