import type { Localized } from './content'
import { levelFor } from './learning'
import type { GameSave } from './save'

interface Wares {
  label: Localized
  description: Localized
  price: number
  level: number
}

export const ITEM_CATALOG = {
  ink: {
    label: { es: 'Tinta reveladora', en: 'Revealing ink' },
    description: { es: 'Revela una palabra que falta.', en: 'Reveals a missing word.' },
    price: 10, level: 1,
  },
  feather: {
    label: { es: 'Pluma de descarte', en: 'Sifting quill' },
    description: { es: 'Tacha una respuesta incorrecta.', en: 'Crosses out an incorrect answer.' },
    price: 12, level: 2,
  },
  map: {
    label: { es: 'Brújula de ideas', en: 'Clue compass' },
    description: { es: 'Ofrece un ejemplo para orientarte.', en: 'Shows a contextual example.' },
    price: 14, level: 2,
  },
  tea: {
    label: { es: 'Infusión de ánimo', en: 'Courage tea' },
    description: { es: 'Recupera 6 puntos de ánimo en un duelo.', en: 'Recovers 6 resolve in a duel.' },
    price: 16, level: 1,
  },
  echo: {
    label: { es: 'Caracola eco', en: 'Echo shell' },
    description: { es: 'Lee un refrán en voz alta.', en: 'Reads a proverb aloud.' },
    price: 9, level: 3,
  },
} satisfies Record<string, Wares>

export const OUTFIT_CATALOG = {
  apprentice: {
    label: { es: 'Capa de aprendiz', en: 'Apprentice cloak' },
    description: { es: 'La capa con la que comenzaste tu viaje.', en: 'The cloak you started your journey in.' },
    price: 0, level: 1,
  },
  indigo: {
    label: { es: 'Capa de añil', en: 'Indigo cloak' },
    description: { es: 'Teñida con el azul profundo de la costa.', en: 'Dyed in the deep blue of the coast.' },
    price: 30, level: 1,
  },
  saffron: {
    label: { es: 'Capa de azafrán', en: 'Saffron cloak' },
    description: { es: 'El color de los puestos del mercado al amanecer.', en: 'The color of the market stalls at sunrise.' },
    price: 44, level: 2,
  },
  jade: {
    label: { es: 'Capa de jade', en: 'Jade cloak' },
    description: { es: 'Un verde que recuerda a las hojas mojadas.', en: 'A green that recalls rain-wet leaves.' },
    price: 58, level: 3,
  },
} satisfies Record<string, Wares>

export type ItemId = keyof typeof ITEM_CATALOG
export type OutfitId = keyof typeof OUTFIT_CATALOG

export function buyItem(save: GameSave, item: ItemId): GameSave {
  const ware = ITEM_CATALOG[item]
  if (save.coins < ware.price || levelFor(save.xp) < ware.level) return save
  return { ...save, coins: save.coins - ware.price, inventory: { ...save.inventory, [item]: (save.inventory[item] ?? 0) + 1 } }
}

export function buyOutfit(save: GameSave, outfit: OutfitId): GameSave {
  const ware = OUTFIT_CATALOG[outfit]
  if (save.wardrobe.includes(outfit)) return equipOutfit(save, outfit)
  if (save.coins < ware.price || levelFor(save.xp) < ware.level) return save
  return { ...save, coins: save.coins - ware.price, wardrobe: [...save.wardrobe, outfit], outfit }
}

export function equipOutfit(save: GameSave, outfit: OutfitId): GameSave {
  return save.wardrobe.includes(outfit) && save.outfit !== outfit ? { ...save, outfit } : save
}

export function useItem(save: GameSave, item: ItemId): GameSave {
  const amount = save.inventory[item] ?? 0
  if (amount === 0) return save
  return { ...save, inventory: { ...save.inventory, [item]: amount - 1 } }
}
