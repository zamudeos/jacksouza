export const langs = ['fr', 'pt', 'en', 'es']
export const translate = (lang) => (s) => s?.split('|')[langs.indexOf(lang)] || s?.split('|')[0] || ''
export const address = '15 rue Moulière, 93410 Vaujours, France'
export const maps = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address)
export const wa = (msg) => 'https://wa.me/33611930053?text=' + encodeURIComponent(msg)
export const colors = [
  ['Rose Ballet', '#e5a89c'],
  ['Blanc Perle', '#fff5e7'],
  ['Bois de Rose', '#b76a65'],
  ['Rouge Paris', '#ae1524'],
  ['Bordeaux', '#580c21'],
  ['Cacao', '#633a31'],
  ['Lavande', '#beaccd'],
  ['Champagne', '#d2a667'],
]
export const shapes = [
  'Amande|Amendoada|Almond|Almendrada',
  'Carré|Quadrada|Square|Cuadrada',
  'Ovale|Oval|Oval|Ovalada',
  'Ballerine|Bailarina|Ballerina|Bailarina',
  'Stiletto',
]
export const sizes = ['Court|Curta|Short|Corta', 'Moyen|Média|Medium|Media', 'Long|Longa|Long|Larga']
export const finishes = [
  'Brillant|Brilhante|Gloss|Brillo',
  'Mat|Fosco|Matte|Mate',
  'French|Francesinha|French|Francesa',
  'Nacré|Perolado|Pearl|Perlado',
  'Chrome|Cromado|Chrome|Cromado',
  'Paillettes|Glitter|Glitter|Purpurina',
]
export const skins = ['#ffdbbd', '#e7ad89', '#c58760', '#995639', '#5e3528']
export const rings = ['Sans|Sem|None|Sin', 'Or|Ouro|Gold|Oro', 'Argent|Prata|Silver|Plata']
export const fingers = [
  'Pouce|Polegar|Thumb|Pulgar',
  'Index|Indicador|Index|Índice',
  'Majeur|Médio|Middle|Medio',
  'Annulaire|Anelar|Ring|Anular',
  'Auriculaire|Mínimo|Little|Meñique',
]
export const base = { c: Array(5).fill(colors[0][1]), skin: 1, ring: 1, size: 1, shape: 0, finish: 0 }
export const describe = (l, palette, t) =>
  l
    ? (new Set(l.c).size === 1 ? [l.c[0]] : l.c)
        .map(
          (c, i) =>
            (new Set(l.c).size === 1 ? '' : t(fingers[i]) + ' – ') +
            (palette.find((p) => p[1] === c)?.[0] || c),
        )
        .join(' + ') +
      ' · ' +
      [shapes[l.shape], sizes[l.size], finishes[l.finish], rings[l.ring]].map(t).join(' · ')
    : ''
export const creations = [
  ['French Lumière', 1, 0, 2, 0],
  ['Rose Parisien', 2, 0, 2, 2],
  ['Lait de Rose', 3, 1, 0, 0],
  ['Perle de Soie', 4, 0, 3, 2],
  ['Rouge Velours', 5, 4, 0, 4],
  ['Dans l’atelier', 6, 0, 0, 0],
]
export const services = [
  [
    'Manucure brésilienne|Manicure brasileira|Brazilian manicure|Manicura brasileña',
    'Soin des cuticules, mise en forme et vernis.|Cuidado das cutículas, formato e esmaltação.|Cuticle care, shaping and polish.|Cuidado de cutículas, forma y esmaltado.',
    35,
    45,
    1,
  ],
  [
    'Vernis semi-permanent|Esmaltação semipermanente|Gel polish|Esmaltado semipermanente',
    'Préparation et pose de couleur sous lampe.|Preparação e aplicação de cor com cabine.|Nail preparation and lamp-cured colour.|Preparación y color con lámpara.',
    45,
    60,
    4,
  ],
  [
    'Extensions en gel|Alongamento em gel|Gel extensions|Extensiones en gel',
    'Longueur et forme sur mesure, finition au choix.|Comprimento e formato sob medida, acabamento à escolha.|Custom length, shape and finish.|Largo y forma a medida, acabado a elegir.',
    75,
    105,
    5,
  ],
  [
    'Renforcement en gel|Banho de gel|Gel overlay|Refuerzo en gel',
    'Une couche de gel sur vos ongles naturels.|Uma camada de gel sobre as unhas naturais.|Gel applied over natural nails.|Una capa de gel sobre la uña natural.',
    55,
    75,
    3,
  ],
  [
    'Remplissage|Manutenção|Refill|Relleno',
    'Entretien des extensions et nouvelle couleur.|Manutenção do alongamento e nova cor.|Extension maintenance and fresh colour.|Mantenimiento de extensiones y nuevo color.',
    50,
    75,
    2,
  ],
  [
    'Dépose|Remoção|Removal|Retirada',
    'Retrait du gel et soin des ongles.|Remoção do gel e cuidado das unhas.|Gel removal and nail care.|Retirada de gel y cuidado de uñas.',
    20,
    30,
    6,
  ],
  ['Décoration|Decoração|Nail art|Decoración', 'Nail art', 10, 15, 4],
].map(([name, desc, price, duration, image], i) => ({
  id: String(i + 1),
  name,
  desc,
  price,
  duration,
  image,
  active: true,
  extra: i === 6,
  payment: 'onsite',
}))
export const initial = {
  palette: colors,
  services,
  staff: ['Jake Souza'],
  hours: [
    '',
    '09:00-12:00,13:00-18:00',
    '09:00-12:00,13:00-18:00',
    '09:00-12:00,13:00-18:00',
    '09:00-12:00,13:00-18:00',
    '09:00-12:00,13:00-18:00',
    '10:00-16:00',
  ],
  gap: 15,
  blocks: [],
  coupons: [],
  stock: [],
  expenses: [],
  gallery: creations.map((c) => c[1]),
  demo: true,
  threshold: 10,
  reward: 10,
  policy: '',
  offers: '',
  activeShapes: [0, 1, 2, 3, 4],
  activeFinishes: [0, 1, 2, 3, 4, 5],
}
export const photo = (n) => (typeof n === 'number' ? '/images/unhas_' + n + '.jpeg' : n)
export const bookLabel = 'Réserver|Agendar|Book now|Reservar'
export const price = (n) => Number(n).toFixed(2).replace('.00', '').replace('.', ',') + ' €'
export const dayLabel = (day, lang, opts = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Date(day + 'T12:00:00Z').toLocaleDateString(lang, { ...opts, timeZone: 'UTC' })
