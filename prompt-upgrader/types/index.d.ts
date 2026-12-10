// `kind: 'answer'` : `improved` est la réponse à la question, pas une réécriture.
export type Draft = { original: string; improved: string; kind?: 'answer' } | null

declare module 'claude-code' {
  interface PluginState {
    'prompt-upgrader': { draft: Draft; isBusy: boolean; level: 1 | 2 | 3 }
  }
}
