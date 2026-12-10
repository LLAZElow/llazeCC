import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Prefs, SceneId, Verre } from '../types'
import { LOOKS, VERRES, theme } from './looks'
import { dessiner } from './scenes'

const PANNEAU = 'fonds'
const SCENES = Object.keys(LOOKS) as SceneId[]
const DEFAUT: Prefs = {
  scene: 'grille',
  animation: true,
  verre: 'moyen',
  bulles: true,
  sons: true,
  perso: ['#7c3aed', '#06b6d4'],
}

const prefsAtom = atom({ plugin: 'fond-ecran', key: 'prefs' } as const, DEFAUT, { shape: 'prefs-1' })

const activiteAtom = atom({ plugin: 'fond-ecran', key: 'activite' } as const, { travail: false, fin: false })

const AIDE = [
  '/fond : ouvre le panneau de réglages',
  `/fond <nom> : ${SCENES.join(', ')}`,
  '/fond perso #7c3aed #06b6d4 : ton fond avec tes deux couleurs',
  '/fond hasard : un décor au hasard',
  '/fond recharger : repose le fond tout de suite',
  '/fond off : retire le fond',
].join('\n')

// Vrai dès que le fond a été posé dans cette session.
let pose = false

/** Pose le thème choisi ; sans les extras si cette version de l'app les refuse. */
async function appliquer($: EngineInterface, prefs: Prefs): Promise<void> {
  if (prefs.scene === 'off') return
  const complet = theme(prefs.scene, prefs)
  try {
    await $.theme.set(complet)
  } catch (erreur) {
    $.ui.log(`fond-ecran : ${String(erreur)}`)
    const { sound: _son, style: _style, ...simple } = complet
    await $.theme.set(simple)
  }
  pose = true
}

/** Relit les réglages gardés et pose le fond : le démarrage, ou le rattrapage. */
async function charger($: EngineInterface): Promise<Prefs> {
  const garde = (await $.store.get('prefs')) as Partial<Prefs> | undefined
  const prefs: Prefs = { ...DEFAUT, ...garde }
  await update($, prefsAtom, () => prefs)
  await appliquer($, prefs)
  return prefs
}

async function changer($: EngineInterface, changement: Partial<Prefs>): Promise<void> {
  const prefs = { ...(await read($, prefsAtom)), ...changement }
  await update($, prefsAtom, () => prefs)
  await $.store.set('prefs', prefs)
  if (prefs.scene === 'off') await $.theme.clear()
  else await appliquer($, prefs)
}

const auHasard = (actuel: Prefs['scene']): SceneId => {
  const autres = SCENES.filter(id => id !== actuel && id !== 'perso')
  return autres[Math.floor(Math.random() * autres.length)] ?? 'aurore'
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    // Le fond d'abord : tout ce qui passe avant lui se voit à l'ouverture d'une discussion.
    await charger($)
    await $.command.register({ name: 'fond', description: "Choisir et régler le fond d'écran" })

    return next(e)
  })

  // Les sous-agents (agentId) ne comptent pas : seule la conversation principale anime la grille.
  on('turn.start', async ($, e, next) => {
    // Rattrapage : si le démarrage a été manqué (mod rechargé en cours de route), le fond se pose ici.
    if (!pose) await charger($).catch(() => undefined)
    if (e.agentId === undefined) await update($, activiteAtom, () => ({ travail: true, fin: false }))
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    // Interrompu ou en erreur : le balayage s'arrête, sans illumination finale.
    if (e.agentId === undefined) {
      await update($, activiteAtom, () => ({ travail: false, fin: e.reason === 'answer' }))
    }
    return next(e)
  })

  on('command.run', { command: 'fond' }, async ($, e) => {
    const [mot = '', ...reste] = e.args.trim().toLowerCase().split(/\s+/)

    if (mot === '') {
      await $.ui.open({ id: PANNEAU, title: "Fond d'écran" })
      return { text: AIDE }
    }
    if (mot === 'recharger') {
      const prefs = await charger($)
      return { text: `Fond « ${prefs.scene} » reposé.` }
    }
    if (mot === 'off') {
      await changer($, { scene: 'off' })
      return { text: 'Fond retiré. /fond aurore pour le remettre.' }
    }
    if (mot === 'perso' && reste.length > 0) {
      const [une, deux] = reste
      const hex = /^#[0-9a-f]{6}$/
      if (reste.length !== 2 || une === undefined || deux === undefined || !hex.test(une) || !hex.test(deux)) {
        return { text: 'Il faut deux couleurs : /fond perso #7c3aed #06b6d4' }
      }
      await changer($, { scene: 'perso', perso: [une, deux] })
      return { text: `Fond perso appliqué : ${une} et ${deux}` }
    }

    const choix =
      mot === 'hasard' ? auHasard((await read($, prefsAtom)).scene) : SCENES.find(id => id === mot)
    if (choix === undefined) return { text: AIDE }
    await changer($, { scene: choix })
    return { text: `Fond « ${LOOKS[choix].nom} » appliqué.` }
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.props.plugin !== 'fond-ecran') return next(e)
    if (e.surface !== 'desktop' && e.surface !== 'mobile') return next(e)
    const { Svg, Shader } = $.ui.resolve(e)
    const prefs = await read($, prefsAtom)
    const id = SCENES.find(un => un === e.props.scene) ?? 'grille'
    const decor = (
      <Svg
        source={dessiner(id, prefs.animation, prefs.perso)}
        alt={`Fond d'écran ${LOOKS[id].nom}`}
        // La grille est une image fixe : sans cadre isolé, elle s'affiche tout de suite.
        isInteractive={id !== 'grille'}
      />
    )

    if (id !== 'grille' || !prefs.animation) return decor
    const activite = await read($, activiteAtom)
    return (
      <Shader module="./grille.shader.ts" values={{ travail: activite.travail ? 1 : 0, fin: activite.fin ? 1 : 0 }}>
        {decor}
      </Shader>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANNEAU }, async ($, e) => {
    const { Box, Text, Button } = $.ui.resolve(e)
    const prefs = await read($, prefsAtom)
    const verres = Object.keys(VERRES) as Verre[]
    const verreSuivant = verres[(verres.indexOf(prefs.verre) + 1) % verres.length] ?? 'moyen'
    const etat = (actif: boolean) => (actif ? 'oui' : 'non')

    return (
      <Box flexDirection="column" gap={1}>
        <Text bold>Décors</Text>
        <Box flexDirection="column">
          {SCENES.map(id => (
            <Button
              key={id}
              label={`${prefs.scene === id ? '● ' : ''}${LOOKS[id].emoji} ${LOOKS[id].nom}`}
              variant={prefs.scene === id ? 'primary' : 'secondary'}
              onPress={() => changer($, { scene: id })}
            />
          ))}
          <Button key="hasard" label="🎲 Au hasard" onPress={() => changer($, { scene: auHasard(prefs.scene) })} />
          <Button key="off" label="Retirer le fond" onPress={() => changer($, { scene: 'off' })} />
        </Box>
        <Text bold>Réglages</Text>
        <Box flexDirection="column">
          <Button key="animation" label={`Animation : ${etat(prefs.animation)}`} onPress={() => changer($, { animation: !prefs.animation })} />
          <Button key="verre" label={`Verre dépoli : ${VERRES[prefs.verre].nom}`} onPress={() => changer($, { verre: verreSuivant })} />
          <Button key="bulles" label={`Bulles stylées : ${etat(prefs.bulles)}`} onPress={() => changer($, { bulles: !prefs.bulles })} />
          <Button key="sons" label={`Ambiance sonore : ${etat(prefs.sons)}`} onPress={() => changer($, { sons: !prefs.sons })} />
        </Box>
        <Text dimColor>Tes couleurs : /fond perso #7c3aed #06b6d4</Text>
        <Text dimColor>Le son démarre avec le haut-parleur en haut de la session.</Text>
      </Box>
    )
  })
}
