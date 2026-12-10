import type { ClientSurface } from 'claude-code'

// La barre : un trait continu à trois crans, et une boule qui glisse dessus.
// Les crans sont aux colonnes 0, 6 et 12.
const STEP = 6
export const WIDTH = 2 * STEP + 1

// La couleur de chaque niveau : bleu marine, mauve pâle, rouge pâle.
// Quand le niveau change, la barre passe progressivement de l'une à l'autre.
type Rgb = readonly [number, number, number]
const STOPS: readonly [Rgb, Rgb, Rgb] = [
  [0x35, 0x5a, 0xb8],
  [0xcb, 0xb2, 0xe8],
  [0xe8, 0x8c, 0x8c],
]
// Un peu transparente : 80 % d'opacité.
const ALPHA = 'cc'

// Le trajet dure 0,5 s. La boule part doucement et accélère sans cesse
// jusqu'au cran, de plus en plus fort (`p³` : l'accélération elle-même grandit).
const DURATION_MS = 500
const FRAME_MS = 16
const STEP_P = FRAME_MS / DURATION_MS
const easeIn = (p: number) => p * p * p
const easeInSpeed = (p: number) => 3 * p * p

// L'étirement : la boule s'allonge vers l'arrière, d'autant plus qu'elle va
// vite. En cases d'étirement par case parcourue à chaque image, plafonné.
const STRETCH_PER_SPEED = 2.5
const MAX_STRETCH = 1.4
// Une fois arrivée, la traîne rattrape la boule : elle garde cette part à chaque image.
const SETTLE = 0.65
// L'écart entre deux disques de la boule étirée : assez petit pour qu'ils se
// chevauchent en une seule forme arrondie.
const DOT_SPACING = 0.15

type Props = { level: number; surface?: string }
type State = {
  // Le niveau déjà dessiné : un autre dans les props lance le trajet.
  seen?: number
  // Pendant le trajet : le point de départ (de 0 à 2) et l'avancement (de 0 à 1).
  from?: number
  progress?: number
  // Après l'arrivée : la longueur de traîne qui reste, en cases, et son sens.
  settle?: number
  dir?: number
}

const clamp = (n: number) => Math.min(2, Math.max(0, n))

const hex = (n: number) => Math.round(n).toString(16).padStart(2, '0')

// La couleur à `t`, de 0 (bleu marine) à 2 (rouge), en passant par le mauve.
export const colorAt = (t: number) => {
  const x = clamp(t)
  const isFirst = x < 1
  const [a, b] = isFirst ? [STOPS[0], STOPS[1]] : [STOPS[1], STOPS[2]]
  const f = isFirst ? x : x - 1
  const mix = (from: number, to: number) => hex(from + (to - from) * f)

  return `#${mix(a[0], b[0])}${mix(a[1], b[1])}${mix(a[2], b[2])}${ALPHA}`
}

// Le trait seul, avec un blanc à la place de chaque cran.
export const TRACK = Array.from({ length: WIDTH }, (_, col) =>
  col % STEP === 0 ? ' ' : '━',
).join('')
// Les trois crans creux seuls, aux mêmes colonnes.
export const RINGS = Array.from({ length: WIDTH }, (_, col) =>
  col % STEP === 0 ? '○' : ' ',
).join('')

// Dans la police de l'appli, les cercles sont dessinés environ 1 pixel plus bas
// que le trait (mesuré sur une capture : 20,5 contre 19,5). Le trait descend
// donc d'autant, en fraction de rangée : environ 1 pixel sur une rangée de 20.
export const LINE_NUDGE = 0.05

// Le trait de fond est plus transparent que la boule et les crans  : 55 %
// d'opacité, en hexadécimal, à la place de celle de la couleur de la barre.
// L'appli desktop sait dessiner une couleur avec transparence ; le terminal
// ne le sait pas, il l'atténue à la place.
export const TRACK_ALPHA = '8c'
// `#rrggbb` ou `#rrggbbaa` : la couleur sans sa transparence.
const solid = (color: string) => color.slice(0, 7)
export const trackColor = (color: string) => `${solid(color)}${TRACK_ALPHA}`

// La colonne de la boule à `t` : une fraction de case, pour un glissement continu.
export const knobLeft = (t: number) => clamp(t) * STEP

// La forme de la boule : où est sa tête (de 0 à 2), de combien de cases sa
// traîne s'étire derrière elle, et dans quel sens elle va.
const shape = (s: State, level: number) => {
  const goal = (s.seen ?? level) - 1

  if (s.from !== undefined && s.progress !== undefined) {
    const distance = goal - s.from
    const head = s.from + distance * easeIn(s.progress)
    const speed = Math.abs(distance) * STEP * easeInSpeed(s.progress) * STEP_P

    return {
      head,
      stretch: Math.min(MAX_STRETCH, speed * STRETCH_PER_SPEED),
      dir: Math.sign(distance),
    }
  }

  return { head: goal, stretch: s.settle ?? 0, dir: s.dir ?? 0 }
}

export default function Bar(props: Props, surface: ClientSurface<State>) {
  const { Box, Text } = surface.elements

  // Une seule horloge par barre, lancée au premier dessin.
  if (surface.state === undefined) {
    surface.every(FRAME_MS, () => {
      const s = surface.state

      if (s?.seen === undefined) {
        return
      }

      // En route : la boule avance, de plus en plus vite.
      if (s.progress !== undefined) {
        const progress = s.progress + STEP_P

        if (progress < 1) {
          surface.setState({ ...s, progress })

          return
        }

        // Arrivée : la tête s'arrête sur le cran, la traîne la rattrape.
        const end = shape({ ...s, progress: 1 }, s.seen)
        surface.setState({ seen: s.seen, settle: end.stretch, dir: end.dir })

        return
      }

      if (s.settle !== undefined) {
        const settle = s.settle * SETTLE

        surface.setState(
          settle < 0.02 ? { seen: s.seen } : { seen: s.seen, settle, dir: s.dir },
        )
      }
    })
    surface.setState({ seen: props.level })
  }

  const s = surface.state ?? { seen: props.level }

  // Un nouveau niveau : la boule part d'où elle est vers son cran.
  if (s.seen !== undefined && s.seen !== props.level) {
    surface.setState(
      surface.isMotionReduced
        ? { seen: props.level }
        : { seen: props.level, from: shape(s, props.level).head, progress: 0 },
    )
  }

  // La couleur et la boule suivent la même valeur : un seul mouvement.
  const { head, stretch, dir } = shape(s, props.level)
  const color = colorAt(head)

  // La boule étirée : des disques qui se chevauchent, de la traîne à la tête.
  const headX = knobLeft(head)
  const tailX = Math.min(WIDTH - 1, Math.max(0, headX - dir * stretch))
  const count = Math.max(1, Math.ceil(Math.abs(headX - tailX) / DOT_SPACING) + 1)
  const trail = Array.from(
    { length: count - 1 },
    (_, i) => tailX + ((headX - tailX) * i) / (count - 1),
  )

  // Un clic sur la barre choisit le cran le plus proche.
  surface.onPointer(e => {
    if (e.type !== 'up') {
      return
    }

    const x = e.fine ? e.fine.x - 0.5 : e.x
    const picked = Math.min(3, Math.max(1, Math.round(x / STEP) + 1))

    if (picked !== props.level) {
      surface.post({ level: picked })
    }
  })

  // Les disques flottent au-dessus du trait, à des positions qui peuvent
  // tomber entre deux cases : l'appli desktop les place au pixel près.
  return (
    <Box mono width={WIDTH} height={1}>
      <Box
        key="track"
        position="absolute"
        top={LINE_NUDGE}
        left={0}
        width={WIDTH}
        height={1}
      >
        {props.surface === 'desktop' ? (
          <Text color={trackColor(color)} wrap="clip">
            {TRACK}
          </Text>
        ) : (
          <Text color={solid(color)} dimColor wrap="clip">
            {TRACK}
          </Text>
        )}
      </Box>
      <Text color={color} wrap="clip">
        {RINGS}
      </Text>
      {trail.map((x, i) => (
        <Box
          key={`trail-${i}`}
          position="absolute"
          top={0}
          left={x}
          width={1}
          height={1}
        >
          <Text color={color} bold>
            ●
          </Text>
        </Box>
      ))}
      <Box
        key="knob"
        position="absolute"
        top={0}
        left={headX}
        width={1}
        height={1}
      >
        <Text color={color} bold>
          ●
        </Text>
      </Box>
    </Box>
  )
}
