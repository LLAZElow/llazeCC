// Ce qui accompagne chaque décor : palette, bulles, verre dépoli et ambiance sonore.
import type { ThemeSetArgs, ThemeSound, ThemeStyle } from 'claude-code'

import type { Prefs, SceneId, Verre } from '../types'
import { makeColors } from './make-colors.js'

type Hex = `#${string}`

type Look = {
  nom: string
  emoji: string
  mode: 'dark' | 'light'
  fond: Hex
  carte: Hex
  panneau: Hex
  menu: Hex
  texte: Hex
  second: Hex
  discret: Hex
  accent: Hex
  moi: Hex
  claude: Hex
  son: ThemeSound
  /** Une bulle pastel unie pour la personne : sans liseré vif ni halo. */
  pastel?: { fond: Hex; texte: Hex }
}

const envoi = (note: string): ThemeSound['cues'] => ({
  send: { layers: [{ wave: 'sine', notes: [note], release: 0.25, gain: 0.25 }] },
  done: { layers: [{ wave: 'bell', notes: ['E5', 'B5'], step: 0.14, release: 1, gain: 0.25 }], reverb: 0.4 },
})

export const LOOKS: Record<SceneId, Look> = {
  grille: {
    nom: 'Grille lumineuse', emoji: '🟪', mode: 'dark',
    fond: '#0b0b0d', carte: '#121215', panneau: '#19191d', menu: '#1d1d22',
    texte: '#f4f3f7', second: '#afa2c5', discret: '#917fad',
    accent: '#a78bfa', moi: '#2e2747', claude: '#121215',
    son: { cues: envoi('G5') },
    pastel: { fond: '#c8c1d9', texte: '#211e2a' },
  },
  aurore: {
    nom: 'Aurore boréale', emoji: '🌌', mode: 'dark',
    fond: '#07131f', carte: '#0b1a28', panneau: '#102131', menu: '#132636',
    texte: '#eefcf6', second: '#adacc9', discret: '#8d88b0',
    accent: '#34d399', moi: '#123f38', claude: '#0b1a28',
    son: { ambience: { layers: [{ wave: 'sine', notes: ['C3', 'G3', 'E4'], drone: true, gain: 0.15, tremolo: { hz: 0.1, depth: 0.5 } }], reverb: 0.7 }, cues: envoi('G5') },
  },
  ocean: {
    nom: 'Océan profond', emoji: '🌊', mode: 'dark',
    fond: '#061a2c', carte: '#0a2236', panneau: '#0e2a41', menu: '#112f47',
    texte: '#ecfaff', second: '#b7b5dc', discret: '#9590c3',
    accent: '#38bdf8', moi: '#0c4260', claude: '#0a2236',
    son: { ambience: { layers: [{ wave: 'brown', drone: true, gain: 0.25, filter: { type: 'lowpass', hz: 300, to: 700 }, tremolo: { hz: 0.12, depth: 0.6 } }] }, cues: envoi('E5') },
  },
  synthwave: {
    nom: 'Synthwave', emoji: '🌆', mode: 'dark',
    fond: '#160730', carte: '#1d0b3b', panneau: '#251047', menu: '#2a134e',
    texte: '#fff0fb', second: '#bca3d3', discret: '#9b7eba',
    accent: '#f472b6', moi: '#55145a', claude: '#1d0b3b',
    son: { ambience: { layers: [{ wave: 'saw', notes: ['A2', 'E3'], drone: true, gain: 0.1, filter: { type: 'lowpass', hz: 350, to: 900 } }], reverb: 0.5 }, cues: envoi('A5') },
  },
  foret: {
    nom: 'Forêt aux lucioles', emoji: '🌲', mode: 'dark',
    fond: '#071a13', carte: '#0c2219', panneau: '#112b20', menu: '#143024',
    texte: '#f3fbea', second: '#b8b4c7', discret: '#978fae',
    accent: '#bef264', moi: '#294319', claude: '#0c2219',
    son: { ambience: { layers: [{ wave: 'pink', drone: true, gain: 0.1, filter: { type: 'lowpass', hz: 900 } }, { wave: 'sine', notes: ['C7', 'D7'], scatter: 0.3, release: 0.1, gain: 0.08 }] }, cues: envoi('D5') },
  },
  cosmos: {
    nom: 'Cosmos', emoji: '🪐', mode: 'dark',
    fond: '#0a0619', carte: '#110b25', panneau: '#18102f', menu: '#1c1336',
    texte: '#f5f1ff', second: '#ae9ec9', discret: '#8e7ab0',
    accent: '#a78bfa', moi: '#32205f', claude: '#110b25',
    son: { ambience: { layers: [{ wave: 'sine', notes: ['D2', 'A2', 'F#3'], drone: true, gain: 0.18 }, { wave: 'bell', notes: ['D6', 'A6', 'E6'], scatter: 0.08, release: 3, gain: 0.07 }], reverb: 0.9 }, cues: envoi('F#5') },
  },
  sakura: {
    nom: 'Sakura', emoji: '🌸', mode: 'light',
    fond: '#fbeaf1', carte: '#fdf2f7', panneau: '#fff9fb', menu: '#fff9fb',
    texte: '#3b1d2c', second: '#62374c', discret: '#7b4d63',
    accent: '#be185d', moi: '#fbd0e4', claude: '#fff9fb',
    son: { ambience: { layers: [{ wave: 'bell', notes: ['C5', 'D5', 'F5', 'G5', 'A5'], scatter: 0.25, release: 2.5, gain: 0.1 }], reverb: 0.7 }, cues: envoi('C6') },
  },
  perso: {
    nom: 'Perso (tes couleurs)', emoji: '🎨', mode: 'dark',
    fond: '#0b0b12', carte: '#12121b', panneau: '#191924', menu: '#1d1d29',
    texte: '#f4f4f8', second: '#aea3c6', discret: '#907faf',
    accent: '#a78bfa', moi: '#2a2a3d', claude: '#12121b',
    son: { cues: envoi('G5') },
  },
}

export const VERRES: Record<Verre, { nom: string; blur: number; opacity: number }> = {
  leger: { nom: 'léger', blur: 8, opacity: 0.35 },
  moyen: { nom: 'moyen', blur: 16, opacity: 0.55 },
  fort: { nom: 'fort', blur: 28, opacity: 0.75 },
}

/** Mélange deux couleurs #rrggbb : `part` de la première. */
export function melange(a: string, b: string, part: number): Hex {
  const canal = (i: number) =>
    Math.round(parseInt(a.slice(i, i + 2), 16) * part + parseInt(b.slice(i, i + 2), 16) * (1 - part))
      .toString(16)
      .padStart(2, '0')
  return `#${canal(1)}${canal(3)}${canal(5)}`
}

/** Le look d'un décor ; pour `perso`, teinté par les couleurs choisies. */
export function lookDe(id: SceneId, couleurs: [string, string]): Look {
  if (id !== 'perso') return LOOKS[id]
  const [une] = couleurs
  return { ...LOOKS.perso, accent: une as Hex, moi: melange(une, '#0b0b12', 0.28) }
}

export function palette(look: Look) {
  const mode = {
    gray: {
      anchors: {
        'surface-0': look.fond,
        'surface-1': look.carte,
        'surface-2': look.panneau,
        'surface-3': look.mode === 'light' ? look.panneau : look.menu,
        'text-primary': look.texte,
        'text-secondary': look.second,
        'text-muted': look.discret,
      },
    },
  }
  return makeColors({
    label: look.nom,
    roles: { accent: look.accent },
    only: look.mode,
    ...(look.mode === 'dark' ? { dark: mode } : { light: mode }),
  })
}

function bulles(look: Look): ThemeStyle {
  const boite = { paddingX: 16, paddingY: 12, color: look.texte, borderWidth: 1 }
  return {
    UserMessage: look.pastel
      ? {
          paddingX: 16,
          paddingY: 12,
          radius: [18, 18, 4, 18],
          color: look.pastel.texte,
          backgroundColor: look.pastel.fond,
          shadow: 'none',
        }
      : {
          ...boite,
          radius: [18, 18, 4, 18],
          backgroundColor: `${look.moi}f2`,
          borderColor: `${look.accent}88`,
          shadow: { y: 4, blur: 14, color: `${look.accent}44` },
        },
    AssistantMessage: {
      ...boite,
      radius: 18,
      backgroundColor: `${look.claude}e6`,
      borderColor: `${look.accent}33`,
    },
    ToolUse: { color: look.texte, backgroundColor: `${look.claude}d9`, radius: 10, paddingX: 10 },
  }
}

export function theme(id: SceneId, prefs: Prefs): ThemeSetArgs {
  const look = lookDe(id, prefs.perso)
  const verre = VERRES[prefs.verre]
  return {
    colors: palette(look).theme,
    overrideColorScheme: look.mode,
    // La grille reste nette : pas de flou, et un voile bien plus fin.
    backdrop: {
      scene: id,
      glass:
        id === 'grille'
          ? { blur: 0, opacity: verre.opacity * 0.3, tint: look.fond }
          : { blur: verre.blur, opacity: verre.opacity, tint: look.carte },
    },
    ...(prefs.bulles ? { style: bulles(look) } : {}),
    ...(prefs.sons ? { sound: look.son } : {}),
  }
}
