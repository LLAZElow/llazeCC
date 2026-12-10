import { expect, test } from 'claude-code/testing'

import { colorAt } from './line'

const BAND = {
  plugin: 'prompt-upgrader',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 20,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 19 },
    view: {},
  },
} as const

// Un clic (appui puis relâchement) sur la barre, à la colonne `x`.
const click = async (
  ui: { pointer: (e: { type: 'down' | 'up'; x: number; y: number; button: 'left'; in: string }) => Promise<void> },
  x: number,
) => {
  await ui.pointer({ type: 'down', x, y: 0, button: 'left', in: 'level' })
  await ui.pointer({ type: 'up', x, y: 0, button: 'left', in: 'level' })
}

test('améliorer, reformuler, revenir en arrière', async ($, on) => {
  let box = 'corrige le bug'
  let version = 0
  let asked = ''
  on('prompt.read', () => ({ value: { text: box, cursor: box.length } }))
  on('prompt.fill', (_, e) => {
    box = e.text

    return { isFilled: true }
  })
  on('session.messages', () => ({
    value: [{ role: 'user', text: 'la page de connexion', toolUses: [] }],
  }))
  on('model.complete', (_, e) => {
    asked = JSON.stringify(e)

    return {
    value: {
      isAnswered: true,
      text: `version ${++version}`,
      model: 'sonnet',
      usage: {
        input_tokens: 1,
        output_tokens: 1,
        cache_read_input_tokens: 0,
        cache_creation_input_tokens: 0,
      },
    },
    }
  })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })

  await ui.press({ key: 'upgrade' })
  expect(box).toBe('version 1')
  expect(asked).toContain('Niveau 2')
  expect(asked).toContain('la page de connexion')

  // Un clic sur le troisième point : niveau 3.
  await click(ui, 12)
  await ui.press({ key: 'retry' })
  expect(box).toBe('version 2')
  expect(asked).toContain('Niveau 3')

  await ui.press({ key: 'undo' })
  expect(box).toBe('corrige le bug')
  await ui.unmount()
})

const REPLY = {
  isAnswered: true,
  text: 'ok',
  model: 'sonnet',
  usage: {
    input_tokens: 1,
    output_tokens: 1,
    cache_read_input_tokens: 0,
    cache_creation_input_tokens: 0,
  },
} as const

const MARINE = '#355ab8cc'
const MAUVE = '#cbb2e8cc'
const ROUGE = '#e88c8ccc'

test('un clic sur la barre choisit le point le plus proche', async ($, on) => {
  let asked = ''
  on('prompt.read', () => ({ value: { text: 'corrige le bug', cursor: 14 } }))
  on('prompt.fill', () => ({ isFilled: true }))
  on('session.messages', () => ({ value: [] }))
  on('model.complete', (_, e) => {
    asked = JSON.stringify(e)

    return { value: REPLY }
  })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })

  // Colonne 2 : plus près du premier point que du deuxième.
  await click(ui, 2)

  await ui.press({ key: 'upgrade' })
  expect(asked).toContain('Niveau 1')
  await ui.unmount()
})

test('la barre est un seul trait continu, en une seule couleur, sans troncature', async $ => {
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })

  for (const [x, n, color] of [[0, 1, MARINE], [12, 3, ROUGE], [6, 2, MAUVE]] as const) {
    await click(ui, x)
    await ui.advance(2000)

    // Le trait et les crans, aux mêmes colonnes et d'une seule couleur :
    // superposés, ils forment « ○━━━━━○━━━━━○ » sans espace entre eux.
    const track = await ui.find({ type: 'Text', text: ' ━━━━━ ━━━━━ ', in: 'level' })
    const rings = await ui.find({ type: 'Text', text: '○     ○     ○', in: 'level' })
    // Le trait de fond est plus transparent (55 %) ; les crans gardent la couleur.
    expect(track?.props.color).toBe(`${color.slice(0, 7)}8c`)
    expect(String(track?.props.color)).toMatch(/^#[0-9a-f]{8}$/)
    expect(rings?.props.color).toBe(color)
    expect(String(track?.props.wrap)).toBe('clip')

    // Le trait descend d'une fraction de rangée pour s'aligner sur les cercles.
    const line = await ui.find({ type: 'Box', key: 'track', in: 'level' })
    expect(line?.props.top).toBe(0.05)

    // La boule, de la même couleur, posée sur le cran du niveau.
    const knob = await ui.find({ type: 'Box', key: 'knob', in: 'level' })
    expect(knob?.props.left).toBe((n - 1) * 6)
    const dot = await ui.find({ type: 'Text', text: '●', in: 'level' })
    expect(dot?.props.color).toBe(color)
  }

  // Posée sur la grille à chasse fixe, à sa largeur exacte.
  const frame = (await ui.findAll({ type: 'Box' })).find(b => b.props.mono)
  expect(frame?.props.width).toBe(13)
  await ui.unmount()
})

test('la barre et ✦ se dessinent sur chaque surface', async $ => {
  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect(await ui.find({ type: 'Button', key: 'upgrade' })).toBeDefined()
    expect(await ui.find({ type: 'Button', key: 'answer' })).toBeDefined()

    if (surface === 'terminal' || surface === 'desktop') {
      expect(await ui.find({ type: 'Text', in: 'level' })).toBeDefined()
    } else {
      expect(await ui.findAll({ type: 'Button' })).toHaveLength(5)
    }

    await ui.unmount()
  }
})

test('sur desktop, un lien sur chaque point choisit le niveau', async ($, on) => {
  let asked = ''
  on('prompt.read', () => ({ value: { text: 'corrige le bug', cursor: 14 } }))
  on('prompt.fill', () => ({ isFilled: true }))
  on('session.messages', () => ({ value: [] }))
  on('model.complete', (_, e) => {
    asked = JSON.stringify(e)

    return { value: REPLY }
  })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })

  // Trois liens, posés aux colonnes des points.
  for (const n of [1, 2, 3]) {
    const spot = (await ui.findAll({ type: 'Box' })).find(b => b.key === `dot-${n}`)
    expect(spot?.props.position).toBe('absolute')
    expect(spot?.props.left).toBe((n - 1) * 6)
    // Coupé à une case : le soulignement du lien ne dépasse pas.
    expect(spot?.props.overflow).toBe('hidden')
    expect(spot?.props.width).toBe(1)
    expect(spot?.props.height).toBe(1)
  }

  await ui.press({
    key: 'dot-link-3',
    link: { href: 'https://example.com/prompt-upgrader/niveau-3' },
  })
  await ui.advance(2000)
  expect((await ui.find({ type: 'Box', key: 'knob', in: 'level' }))?.props.left).toBe(12)

  await ui.press({ key: 'upgrade' })
  expect(asked).toContain('Niveau 3')
  await ui.unmount()
})

test("la boule accélère jusqu'au cran, en même temps que la couleur change", async $ => {
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const frame = async () => {
    const knob = await ui.find({ type: 'Box', key: 'knob', in: 'level' })
    const dot = await ui.find({ type: 'Text', text: '●', in: 'level' })

    return { left: Number(knob?.props.left), color: String(dot?.props.color) }
  }

  await click(ui, 0)
  await ui.advance(2000)
  await click(ui, 12)

  // Juste après le clic, la boule est encore au départ, comme la couleur.
  expect((await frame()).left).toBe(0)

  const lefts: number[] = []

  for (let i = 0; i < 50; i++) {
    await ui.advance(16)
    const { left, color } = await frame()
    lefts.push(left)

    // À chaque image, la couleur est exactement celle de la place de la boule.
    expect(color).toBe(colorAt(left / 6))
  }

  // En continu, jamais en arrière, et chaque pas plus long que le précédent :
  // la vitesse augmente jusqu'au cran.
  expect(lefts.some(x => !Number.isInteger(x))).toBe(true)
  expect(lefts).toEqual([...lefts].sort((a, b) => a - b))
  const moving = lefts.filter(x => x < 12)
  const steps = moving.slice(1).map((x, i) => x - (moving[i] ?? 0))
  steps.slice(1).forEach((step, i) => {
    expect(step).toBeGreaterThan(steps[i] ?? 0)
  })
  expect(lefts[lefts.length - 1]).toBe(12)
  await ui.unmount()
})

test("la boule s'étire en plein mouvement, puis se reforme à l'arrivée", async $ => {
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  // La longueur de la boule : de son disque le plus en arrière à sa tête.
  const length = async () => {
    const boxes = await ui.findAll({ type: 'Box', in: 'level' })
    const lefts = boxes
      .filter(b => b.key === 'knob' || b.key?.startsWith('trail-'))
      .map(b => Number(b.props.left))

    return Math.max(...lefts) - Math.min(...lefts)
  }

  await click(ui, 0)
  await ui.advance(2000)
  // Au repos : un seul disque.
  expect(await length()).toBe(0)

  await click(ui, 12)

  const lengths: number[] = []

  for (let i = 0; i < 49; i++) {
    await ui.advance(16)
    lengths.push(await length())
  }

  // Plus elle va vite, plus elle s'étire, jusqu'à plus d'une case.
  expect(lengths[5] ?? 0).toBeLessThan(lengths[30] ?? 0)
  expect(Math.max(...lengths)).toBeGreaterThan(1)

  // Arrivée : la traîne rattrape la tête, et la boule redevient ronde.
  await ui.advance(1000)
  expect(await length()).toBe(0)
  await ui.unmount()
})

test('dans le terminal, le trait de fond est atténué', async $ => {
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const track = await ui.find({ type: 'Text', text: /━━━━━/, in: 'level' })

  expect(track?.props.dimColor).toBe(true)
  expect(String(track?.props.color)).toHaveLength(7)
  await ui.unmount()
})

test('⚡ répond à la question dans la zone de saisie, ↶ la remet', async ($, on) => {
  let box = 'quelle commande liste les fichiers ?'
  let asked = ''
  on('prompt.read', () => ({ value: { text: box, cursor: box.length } }))
  on('prompt.fill', (_, e) => {
    box = e.text

    return { isFilled: true }
  })
  on('session.messages', () => ({ value: [] }))
  on('model.complete', (_, e) => {
    asked = JSON.stringify(e)

    return { value: { ...REPLY, text: 'ls' } }
  })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })

  await ui.press({ key: 'answer' })
  expect(box).toBe('ls')
  expect(asked).toContain('quelle commande liste les fichiers')
  expect(asked).toContain('tu réponds seulement')

  await ui.press({ key: 'retry' })
  expect(box).toBe('ls')

  await ui.press({ key: 'undo' })
  expect(box).toBe('quelle commande liste les fichiers ?')
  await ui.unmount()
})
