import { t, type Text } from '../i18n/text';

export type HatId = 'cap' | 'hard-hat' | 'ranger' | 'headband' | 'beanie';

interface Clothes {
  skin: string;
  hair: string;
  /** Without one, a clean shave. */
  beard?: string;
  shirt: string;
  logo?: string;
  pants: string;
  shoe: string;
  sole: string;
  /** Long trousers cover the shin; with `all`, the sleeves cover the forearm too. */
  long?: 'legs' | 'all';
  /** Coat over the clothes, open at the front. */
  coat?: string;
  /** Vest with a reflective band. */
  band?: string;
  hat?: readonly [id: HatId, color: string, detail: string];
  glasses?: boolean;
  longHair?: boolean;
}

interface Shades {
  shade: string;
  hairLight: string;
  shirtShade: string;
  pantsShade: string;
}

export type Outfit = Clothes & Shades;

/** `#rgb`, darker or lighter. */
const tone = (color: string, times: number, plus = 0): string =>
  color.replace(/\w/g, (digit) => Math.min(15, Math.round(parseInt(digit, 16) * times + plus)).toString(16));

/**
 * `basics` are the colours of skin, hair, shirt, trousers, shoes and soles, in that order. The side in shadow comes
 * from each of them, unless the outfit says otherwise.
 */
function dress(basics: string, extras: Partial<Outfit>): Outfit {
  const [skin, hair, shirt, pants, shoe, sole] = basics.split(' ');
  return {
    skin,
    hair,
    shirt,
    pants,
    shoe,
    sole,
    shade: tone(skin, 0.8),
    hairLight: tone(hair, 1, 1.6),
    shirtShade: tone(shirt, 0.75),
    pantsShade: tone(pants, 0.72),
    ...extras,
  };
}

const BEARD = '#854';
const LOGO = '#fa0';

interface Skin {
  name: Text;
  /** Only the ones the player can wear. The others are guides. */
  playable: boolean;
  outfit: Outfit;
}

export const SKINS = {
  joaquin: { name: t('Joaquín', 'Joaquín'), playable: true, outfit: dress('#ea8 #322 #296 #234 #fa0 #fed', { beard: BEARD, logo: LOGO }) },
  professor: {
    name: t('Professor', 'Profesor'),
    playable: true,
    outfit: dress('#ea8 #322 #853 #554 #432 #321', { beard: BEARD, logo: '#eec', glasses: true, long: 'all' }),
  },
  'hard-hat': {
    name: t('Hard hat', 'Casco de obra'),
    playable: true,
    outfit: dress('#ea8 #322 #e62 #356 #853 #321', { beard: BEARD, band: '#eec', hat: ['hard-hat', '#fb2', '#d80'], long: 'legs' }),
  },
  'lab-coat': {
    name: t('Lab coat', 'Bata de laboratorio'),
    playable: true,
    outfit: dress('#ea8 #322 #296 #457 #eff #9ab', { beard: BEARD, coat: '#eff', shirtShade: '#bcc', glasses: true, long: 'all' }),
  },
  gold: {
    name: t('Gold', 'Dorado'),
    playable: true,
    outfit: dress('#fd6 #a61 #fb2 #c70 #fea #d80', { beard: '#c81', logo: '#fec', hat: ['headband', '#fec', '#ec5'] }),
  },
  coach: {
    name: t('Coach', 'Coach'),
    playable: false,
    outfit: dress('#853 #211 #d33 #223 #fff #d33', { logo: '#fff', hat: ['cap', '#223', '#d33'], long: 'legs' }),
  },
  technician: {
    name: t('Solar technician', 'Técnico solar'),
    playable: false,
    outfit: dress('#eb9 #a53 #37c #347 #643 #322', { band: '#fc4', hat: ['hard-hat', '#ffe', '#ccc'], longHair: true, long: 'all' }),
  },
  loader: {
    name: t('Warehouse loader', 'Mozo de almacén'),
    playable: false,
    outfit: dress('#d96 #543 #673 #654 #322 #111', { beard: '#654', band: '#fe5', hat: ['beanie', '#d52', '#a42'], long: 'legs' }),
  },
  ranger: {
    name: t('Forest ranger', 'Guarda forestal'),
    playable: false,
    outfit: dress('#eca #666 #b95 #453 #542 #321', { logo: '#ed8', hat: ['ranger', '#864', '#532'], longHair: true, long: 'all' }),
  },
  student: {
    name: t('Student', 'Estudiante'),
    playable: false,
    outfit: dress('#a64 #211 #fff #36a #d34 #fff', { shirtShade: '#cdd', logo: '#d34', longHair: true }),
  },
} as const satisfies Record<string, Skin>;

export type SkinId = keyof typeof SKINS;
export const SKIN_IDS = Object.keys(SKINS) as SkinId[];

export const isSkinId = (value: unknown): value is SkinId =>
  typeof value === 'string' && Object.hasOwn(SKINS, value) && SKINS[value as SkinId].playable;
