export type Localized = { es: string; en: string };

export const words = (es: string, en: string): Localized => ({ es, en });
export const route = ['alba', 'mercado', 'bosque', 'puerto', 'valle', 'sierra', 'mascaras', 'castillo'] as const;
export type Region = typeof route[number];
