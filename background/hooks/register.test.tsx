import { expect, test } from 'claude-code/testing'

const SCENES = ['grille', 'aurore','ocean', 'synthwave', 'foret', 'cosmos', 'sakura', 'perso']

const PANNEAU = {
  plugin: 'background',
  component: 'Pane',
  requestId: 'fonds',
  surface: 'desktop',
  props: {
    title: "Fond d'écran",
    isFocused: false,
    bodyColumns: 40,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 30 },
    view: {},
  },
} as const

test('chaque décor se dessine', async $ => {
  for (const scene of SCENES) {
    const ui = await $.ui.mount({
      plugin: 'background',
      component: 'Backdrop',
      requestId: 'backdrop',
      surface: 'desktop',
      props: { scene, plugin: 'background', glass: false },
    })
    const image = await ui.find({ type: 'Svg' })
    expect(image !== undefined).toBe(true)
    expect(image?.props.isInteractive === true).toBe(scene !== 'grille')
    await ui.unmount()
  }
})

test("au démarrage, le fond passe avant la commande", async ($, on) => {
  const ordre: string[] = []
  on('store.get', () => ({ value: undefined }))
  on('theme.set', () => {
    ordre.push('theme')
    return { value: { isDrawn: true, requestId: 'backdrop' } }
  })
  on('command.register', () => {
    ordre.push('commande')
    return { value: { command: 'fond' } }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  expect(ordre.join(' puis ')).toBe('theme puis commande')
})

test("si le démarrage est manqué, le fond se pose au premier message", async ($, on) => {
  const poses: unknown[] = []
  on('store.get', () => ({ value: undefined }))
  on('theme.set', (_, e) => {
    poses.push(e)
    return { value: { isDrawn: true, requestId: 'backdrop' } }
  })
  on('turn.start', (_, e) => ({ turnId: e.turnId }))

  await $.turn.start({ text: 'salut', turnId: 't1' })

  expect(poses.length).toBeGreaterThan(0)
})

test('la grille suit le travail de Claude', async ($, on) => {
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  const ui = await $.ui.mount({
    plugin: 'background',
    component: 'Backdrop',
    requestId: 'backdrop',
    surface: 'desktop',
    props: { scene: 'grille', plugin: 'background', glass: false },
  })
  const valeurs = async () => JSON.stringify((await ui.find({ type: 'Shader' }))?.props.values)

  await $.turn.start({ text: 'salut', turnId: 't1' })
  expect(await valeurs()).toBe('{"travail":1,"fin":0}')

  await $.turn.complete({ turnId: 't1', answer: 'ok', durationMs: 1, isAborted: false, reason: 'answer' })
  expect(await valeurs()).toBe('{"travail":0,"fin":1}')
  await ui.unmount()
})

test('un clic dans le panneau pose le décor et le retient', async ($, on) => {
  const poses: unknown[] = []
  const gardes: unknown[] = []
  on('theme.set', (_, e) => {
    poses.push(e)
    return { value: { isDrawn: true, requestId: 'backdrop' } }
  })
  on('store.set', (_, e) => {
    gardes.push(e)
    return { value: undefined }
  })

  const ui = await $.ui.mount(PANNEAU)
  await ui.press({ key: 'ocean' })

  expect(JSON.stringify(poses)).toContain('"scene":"ocean"')
  expect(JSON.stringify(gardes)).toContain('"scene":"ocean"')
  await ui.unmount()
})
