// Les décors, en SVG pur : 1600 x 1000, rognés pour remplir toute fenêtre.
// Le sujet reste sur les bords : le texte est au milieu, la saisie en bas.
import type { SceneId } from '../types'

/** Hasard à graine fixe : le même décor à chaque redessin. */
function hasard(graine: number): () => number {
  let a = graine
  return () => {
    a = (a * 16807) % 2147483647
    return a / 2147483647
  }
}

const n = (v: number) => Math.round(v * 10) / 10

function repeter(nombre: number, graine: number, un: (r: () => number, i: number) => string): string {
  const r = hasard(graine)
  return Array.from({ length: nombre }, (_, i) => un(r, i)).join('')
}

function degrade(id: string, couleurs: string[]): string {
  const stops = couleurs
    .map((c, i) => `<stop offset="${n(i / (couleurs.length - 1))}" stop-color="${c}"/>`)
    .join('')
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops}</linearGradient>`
}

function halo(id: string, couleur: string, force: number): string {
  return `<radialGradient id="${id}"><stop offset="0" stop-color="${couleur}" stop-opacity="${force}"/><stop offset="1" stop-color="${couleur}" stop-opacity="0"/></radialGradient>`
}

const ciel = (id: string) => `<rect width="1600" height="1000" fill="url(#${id})"/>`

function etoiles(nombre: number, graine: number, hauteur: number): string {
  return repeter(nombre, graine, (r, i) => {
    const scintille = i % 4 === 0 ? ` class="scintille" style="animation-delay:-${n(r() * 8)}s"` : ''
    return `<circle cx="${n(r() * 1600)}" cy="${n(r() * hauteur)}" r="${n(0.6 + r() * 1.5)}" fill="#fff" opacity="${n(0.3 + r() * 0.6)}"${scintille}/>`
  })
}

const SCINTILLE = '.scintille{animation:sc 7s ease-in-out infinite}@keyframes sc{50%{opacity:.12}}'

type Decor = { corps: string; css: string }

function aurore(): Decor {
  const rideau = (d: string, id: string, delai: number) =>
    `<path class="rideau" style="animation-delay:-${delai}s" d="${d}" fill="url(#${id})"/>`
  return {
    corps:
      `<defs>${degrade('c', ['#030814', '#07182b', '#0b2233'])}${degrade('v', ['#34f5a500', '#34f5a566', '#34f5a500'])}${degrade('b', ['#38bdf800', '#38bdf855', '#38bdf800'])}${degrade('m', ['#a78bfa00', '#a78bfa55', '#a78bfa00'])}</defs>` +
      ciel('c') +
      etoiles(150, 11, 700) +
      rideau('M-200 120C200 20 500 300 900 160S1500 60 1800 200V480C1400 380 1200 560 800 430S200 360-200 500Z', 'v', 0) +
      rideau('M-200 60C300 180 600 0 1000 90S1500 260 1800 80V340C1500 480 1100 260 800 350S200 420-200 300Z', 'b', 9) +
      rideau('M-200 240C100 160 500 420 800 280S1400 220 1800 360V560C1400 470 1100 620 700 520S100 500-200 600Z', 'm', 17) +
      '<path d="M0 880L190 740L330 840L520 690L760 900L980 780L1180 880L1370 700L1600 850V1000H0Z" fill="#050d18"/>' +
      '<path d="M0 940L260 860L540 950L860 880L1200 960L1600 890V1000H0Z" fill="#020710"/>',
    css:
      SCINTILLE +
      '.rideau{animation:ri 26s ease-in-out infinite alternate;transform-origin:800px 300px}@keyframes ri{from{transform:translateX(-70px) scaleY(.9)}to{transform:translateX(80px) scaleY(1.15)}}',
  }
}

function ocean(): Decor {
  const vague = (y: number, couleur: string, duree: number) => {
    let d = `M-800 ${y}`
    for (let x = -800; x < 2400; x += 400) d += `q100 -34 200 0t200 0`
    return `<path class="vague" style="animation-duration:${duree}s" d="${d}V1000H-800Z" fill="${couleur}"/>`
  }
  const bulles = repeter(34, 23, r =>
    `<circle class="bulle" style="animation-delay:-${n(r() * 30)}s;animation-duration:${n(22 + r() * 20)}s" cx="${n(r() * 1600)}" cy="${n(500 + r() * 500)}" r="${n(2 + r() * 7)}" fill="none" stroke="#a5f3fc" stroke-opacity=".4" stroke-width="1.5"/>`,
  )
  const rayons = [150, 520, 1000, 1380]
    .map((x, i) => `<path class="rayon" style="animation-delay:-${i * 4}s" d="M${x} -20h90L${x + 260} 1000h-240Z" fill="url(#r)"/>`)
    .join('')
  return {
    corps:
      `<defs>${degrade('c', ['#0a4a6b', '#06253f', '#020b18'])}${degrade('r', ['#bae6fd30', '#bae6fd00'])}</defs>` +
      ciel('c') +
      rayons +
      bulles +
      vague(790, '#0e4f6e66', 21) +
      vague(860, '#0a3a5699', 15) +
      vague(930, '#04162acc', 11),
    css:
      '.vague{animation:va 15s linear infinite}@keyframes va{to{transform:translateX(400px)}}' +
      '.bulle{animation:bu 30s linear infinite}@keyframes bu{from{transform:translateY(120px)}to{transform:translateY(-900px)}}' +
      '.rayon{animation:ry 14s ease-in-out infinite}@keyframes ry{50%{opacity:.35;transform:translateX(40px)}}',
  }
}

function synthwave(): Decor {
  const fentes = [0, 1, 2, 3, 4, 5]
    .map(i => `<rect x="580" y="${520 + i * 28}" width="440" height="${4 + i * 2}" fill="#2a0a4a"/>`)
    .join('')
  const fuyantes = Array.from({ length: 25 }, (_, i) => {
    const x = (i - 12) * 90
    return `<path d="M${800 + x} 660L${800 + x * 6} 1000" stroke="#f472b6" stroke-width="2" opacity=".7"/>`
  }).join('')
  const horizontales = Array.from(
    { length: 9 },
    (_, i) => `<path class="grille" style="animation-delay:-${n(i * 1.1)}s" d="M0 660H1600" stroke="#f472b6" stroke-width="2"/>`,
  ).join('')
  return {
    corps:
      `<defs>${degrade('c', ['#0b0320', '#2a0a4a', '#6b1560'])}${degrade('s', ['#fde047', '#fb7185', '#db2777'])}${halo('h', '#fb7185', 0.55)}</defs>` +
      ciel('c') +
      etoiles(100, 31, 420) +
      '<circle class="halo" cx="800" cy="560" r="400" fill="url(#h)"/>' +
      '<circle cx="800" cy="520" r="180" fill="url(#s)"/>' +
      fentes +
      '<path d="M0 660L170 520L300 610L430 540L600 660ZM1000 660L1180 530L1290 600L1430 490L1600 660Z" fill="#17052e" stroke="#c026d3" stroke-width="2"/>' +
      '<rect y="660" width="1600" height="340" fill="#12032a"/>' +
      fuyantes +
      horizontales,
    css:
      SCINTILLE +
      '.grille{animation:gr 9.9s cubic-bezier(.6,0,1,1) infinite}@keyframes gr{from{transform:translateY(0);opacity:0}15%{opacity:.8}to{transform:translateY(340px);opacity:.8}}' +
      '.halo{animation:ha 9s ease-in-out infinite}@keyframes ha{50%{opacity:.6}}',
  }
}

function foret(): Decor {
  const sapins = (graine: number, base: number, couleur: string, taille: number) =>
    repeter(30, graine, (r, i) => {
      const x = i * 56 + r() * 30
      const h = taille * (0.6 + r() * 0.8)
      return `<path d="M${n(x)} ${n(base - h)}L${n(x + h * 0.26)} ${base}H${n(x - h * 0.26)}Z" fill="${couleur}"/>`
    }) + `<rect y="${base - 2}" width="1600" height="${1002 - base}" fill="${couleur}"/>`
  const lucioles = repeter(45, 47, r => {
    const x = n(r() * 1600)
    const y = n(380 + r() * 560)
    return `<g class="luciole" style="animation-delay:-${n(r() * 18)}s;animation-duration:${n(14 + r() * 12)}s"><circle cx="${x}" cy="${y}" r="14" fill="url(#l)"/><circle cx="${x}" cy="${y}" r="2.2" fill="#fef9c3"/></g>`
  })
  return {
    corps:
      `<defs>${degrade('c', ['#05140f', '#0c2b22', '#17402f'])}${halo('l', '#fde047', 0.55)}${halo('u', '#d9f99d', 0.35)}</defs>` +
      ciel('c') +
      etoiles(60, 41, 380) +
      '<circle cx="1330" cy="170" r="190" fill="url(#u)"/><circle cx="1330" cy="170" r="52" fill="#ecfccb"/>' +
      sapins(5, 830, '#0f3326', 260) +
      sapins(9, 920, '#09241b', 220) +
      sapins(13, 1000, '#041410', 170) +
      lucioles,
    css:
      SCINTILLE +
      '.luciole{animation:lu 20s ease-in-out infinite}@keyframes lu{0%,100%{transform:translate(0,0);opacity:.9}30%{transform:translate(30px,-40px);opacity:.25}60%{transform:translate(-25px,-20px);opacity:1}}',
  }
}

function cosmos(): Decor {
  const nebuleuse = (x: number, y: number, r: number, id: string, delai: number) =>
    `<circle class="nuage" style="animation-delay:-${delai}s" cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`
  return {
    corps:
      `<defs>${degrade('c', ['#05030f', '#0d0722', '#05030f'])}${halo('v', '#8b5cf6', 0.45)}${halo('r', '#ec4899', 0.32)}${halo('b', '#06b6d4', 0.32)}${degrade('p', ['#fdba74', '#9a3412'])}</defs>` +
      ciel('c') +
      nebuleuse(240, 230, 480, 'v', 0) +
      nebuleuse(1360, 720, 520, 'b', 11) +
      nebuleuse(1180, 220, 330, 'r', 22) +
      etoiles(240, 53, 1000) +
      '<g class="planete"><circle cx="1390" cy="230" r="70" fill="url(#p)"/><ellipse cx="1390" cy="230" rx="128" ry="26" fill="none" stroke="#fed7aa" stroke-opacity=".7" stroke-width="6" transform="rotate(-18 1390 230)"/></g>' +
      '<path class="filante" d="M0 0l-130 -52" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity="0"/>',
    css:
      SCINTILLE +
      '.nuage{animation:nu 34s ease-in-out infinite alternate}@keyframes nu{to{transform:translate(60px,-40px)}}' +
      '.planete{animation:pl 18s ease-in-out infinite alternate}@keyframes pl{to{transform:translateY(24px)}}' +
      '.filante{animation:fi 13s linear infinite}@keyframes fi{0%{transform:translate(300px,80px);opacity:0}3%{opacity:.9}11%{transform:translate(900px,320px);opacity:0}100%{transform:translate(900px,320px);opacity:0}}',
  }
}

function sakura(): Decor {
  const petales = repeter(46, 61, r => {
    const x = n(r() * 1700 - 50)
    const y = n(r() * 1000)
    const t = n(0.7 + r() * 0.9)
    return `<g transform="translate(${x} ${y}) scale(${t})"><path class="petale" style="animation-delay:-${n(r() * 30)}s;animation-duration:${n(20 + r() * 16)}s" d="M0 0C8 -12 22 -8 18 4C14 14 2 12 0 0Z" fill="${r() > 0.5 ? '#f9a8d4' : '#fbcfe8'}"/></g>`
  })
  const fleurs = repeter(80, 67, (r, i) => {
    const gauche = i % 2 === 0
    const x = gauche ? r() * 380 : 1600 - r() * 300
    const y = gauche ? r() * 230 : r() * 170
    return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(12 + r() * 22)}" fill="${r() > 0.5 ? '#f9a8d4' : '#fbcfe8'}" opacity=".85"/>`
  })
  return {
    corps:
      `<defs>${degrade('c', ['#fdf2f8', '#fce7f3', '#ffedd5'])}${halo('s', '#fb923c', 0.35)}</defs>` +
      ciel('c') +
      '<circle cx="1220" cy="360" r="260" fill="url(#s)"/>' +
      '<path d="M0 900Q300 780 640 890T1260 860T1600 880V1000H0Z" fill="#f5d0e0"/>' +
      '<path d="M0 950Q400 880 820 955T1600 930V1000H0Z" fill="#e9b8cf"/>' +
      '<path d="M-20 40Q200 90 300 200M90 90Q200 60 330 40M1620 30Q1450 60 1360 160" fill="none" stroke="#7c4a4a" stroke-width="12" stroke-linecap="round"/>' +
      fleurs +
      petales,
    css: '.petale{animation:pe 28s linear infinite}@keyframes pe{0%{transform:translate(0,-200px) rotate(0);opacity:0}10%{opacity:1}90%{opacity:1}100%{transform:translate(170px,520px) rotate(420deg);opacity:0}}',
  }
}

function perso([une, deux]: [string, string]): Decor {
  const orbe = repeter(7, 71, (r, i) => {
    const x = i % 2 === 0 ? r() * 520 : 1600 - r() * 520
    return `<circle class="orbe" style="animation-delay:-${n(r() * 30)}s;animation-duration:${n(24 + r() * 18)}s" cx="${n(x)}" cy="${n(r() * 1000)}" r="${n(220 + r() * 220)}" fill="url(#${i % 3 === 0 ? 'b' : 'a'})"/>`
  })
  return {
    corps:
      `<defs>${halo('a', une, 0.5)}${halo('b', deux, 0.5)}</defs>` +
      '<rect width="1600" height="1000" fill="#0b0b12"/>' +
      orbe +
      etoiles(70, 73, 1000),
    css:
      SCINTILLE +
      '.orbe{animation:or 30s ease-in-out infinite alternate}@keyframes or{to{transform:translate(140px,-110px)}}',
  }
}

/** La grille éteinte, sans viewBox : les carrés gardent leur taille, comme sous le shader. */
const GRILLE =
  '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">' +
  '<defs><pattern id="g" width="20" height="20" patternUnits="userSpaceOnUse"><rect x="5.5" y="5.5" width="9" height="9" rx="2.5" fill="none" stroke="#0e0d10" stroke-width="1"/></pattern></defs>' +
  '<rect width="100%" height="100%" fill="#0b0b0d"/><rect width="100%" height="100%" fill="url(#g)"/></svg>'

export function dessiner(id: SceneId, animation: boolean, couleurs: [string, string]): string {
  if (id === 'grille') return GRILLE
  const decors: Record<Exclude<SceneId, 'grille'>, () => Decor> = {
    aurore,
    ocean,
    synthwave,
    foret,
    cosmos,
    sakura,
    perso: () => perso(couleurs),
  }
  const { corps, css } = decors[id]()
  const style = animation ? `<style>${css}</style>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">${style}${corps}</svg>`
}
