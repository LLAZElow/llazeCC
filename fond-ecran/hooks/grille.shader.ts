// La grille qui s'allume : chaque petit carré s'éclaire au passage de la souris, puis s'éteint doucement.
import { abs, buffer, clamp, cos, dot, dt, exp, first, floor, fresh, length, max, min, mix, picture, pointers, shader, size, smoothstep, time, values, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// Ce que le mod dit au shader : Claude travaille, ou vient de finir sa réponse.
const claude = values({ travail: [0, 1], fin: [0, 1] })

// Un seul point de mémoire : x = la valeur « fin » d'avant, y = les secondes d'illumination qui restent.
const final: Buffer = buffer({ size: [1, 1], float: 16 }, p => {
  const avant = vec4(final.sample(p.uv))
  let reste = max(avant.y - dt, 0)
  if (claude.fin > 0.5 && avant.x <= 0.5) reste = 2
  // Au premier affichage ou après un redimensionnement, rien ne s'allume.
  if (first || fresh) reste = 0
  return vec4(claude.fin, reste, 0, 0)
})

// La mémoire de la lueur : elle garde la trace et la fait pâlir à chaque image.
const trace: Buffer = buffer({ scale: 0.25, float: 16 }, p => {
  const centre = vec2((floor(p.point / 20) + 0.5) * 20)
  let lueur = trace.sample(p.uv).x * exp(-dt * 2.2)

  for (const souris of pointers) {
    // Distance au trajet parcouru depuis l'image d'avant, pour une trace sans trous.
    const trajet = vec2(souris.at - souris.was)
    const vers = vec2(centre - souris.was)
    const part = clamp(dot(vers, trajet) / max(dot(trajet, trajet), 0.001), 0, 1)
    const distance = length(vec2(vers - trajet * part))
    const presence = 1 - clamp(souris.gone, 0, 1)
    lueur = max(lueur, smoothstep(70, 8, distance) * presence)
  }

  return vec4(lueur)
})

export default shader({
  fps: 30,
  passes: [
    trace,
    final,
    picture(p => {
      const centre = vec2((floor(p.point / 20) + 0.5) * 20)
      const lueur = trace.sample(p.uv).x

      const ecart = vec2(abs(p.point - centre))
      // Distance au bord d'un carré arrondi : demi-côté 4,5, rayon des coins 2,5.
      const coin = vec2(ecart - 2)
      const bord = length(vec2(max(coin, 0))) + min(max(coin.x, coin.y), 0) - 2.5
      // Le contour seul : un trait d'un point sur ce bord.
      const contour = 1 - smoothstep(0.35, 0.85, abs(bord))

      const fond = vec3(0.043, 0.043, 0.051)
      const eteint = vec3(0.053, 0.051, 0.063)
      const allume = vec3(0.651, 0.49, 0.847)

      // Pendant le travail : une bande douce va de gauche à droite, puis revient.
      const place = (0.5 - 0.5 * cos(time * 1.3)) * size.x
      const balayage = smoothstep(240, 0, abs(centre.x - place)) * claude.travail

      // À la fin : toute la grille monte en lumière, puis s'éteint.
      const ecoule = 2 - final.sample(vec2(0.5)).y
      const eclat = smoothstep(0, 0.45, ecoule) * smoothstep(2, 0.6, ecoule)

      // La souris prend 20 % du mauve, le balayage 22 %, l'illumination finale 30 %.
      const force = max(lueur * 0.2, max(balayage * 0.22, eclat * 0.3))
      const trait = vec3(mix(eteint, allume, force))

      return vec4(vec3(mix(fond, trait, contour)), 1)
    }),
  ],
})
