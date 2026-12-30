export const LANGS = ['en', 'es'] as const;
export type Lang = (typeof LANGS)[number];

/** Copy that a visitor reads as a sentence: always in both languages. */
export type Text = Readonly<Record<Lang, string>>;

/** Proper names and technologies may be a plain string; anything else is a `Text`. */
export type Copy = string | Text;

export const t = (en: string, es: string): Text => ({ en, es });

export const say = (copy: Copy, lang: Lang): string => (typeof copy === 'string' ? copy : copy[lang]);
