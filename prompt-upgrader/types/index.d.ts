export type Draft = { original: string; improved: string } | null

declare module 'claude-code' {
  interface PluginState {
    'prompt-upgrader': { draft: Draft; isBusy: boolean; level: 1 | 2 | 3 }
  }
}
