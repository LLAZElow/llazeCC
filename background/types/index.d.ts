export type SceneId =
  | 'grille'
  | 'aurore'
  | 'ocean'
  | 'synthwave'
  | 'foret'
  | 'cosmos'
  | 'sakura'
  | 'perso'

export type Verre = 'leger' | 'moyen' | 'fort'

export type Prefs = {
  scene: SceneId | 'off'
  animation: boolean
  verre: Verre
  bulles: boolean
  sons: boolean
  perso: [string, string]
}

/** Claude travaille, ou vient de terminer sa réponse. */
export type Activite = { travail: boolean; fin: boolean }

declare module 'claude-code' {
  interface PluginState {
    'background': { prefs: Shaped<Prefs>; activite: Activite }
  }
}
