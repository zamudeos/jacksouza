import http from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { mkdirSync, existsSync, readFileSync, writeFileSync, createReadStream } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
import { DateTime } from 'luxon'
import { AsyncLocalStorage } from 'node:async_hooks'
import pg from 'pg'
import { initial, translate, describe, address, langs } from './src/data.js'
import { busy, notify, integrations, checkout, verified, updateGoogle } from './sync.js'

const env = process.env,
  dir = resolve(env.DATA_DIR || 'private'),
  zone = 'Europe/Paris'
const now = () => DateTime.now().setZone(zone),
  id = () => randomBytes(24).toString('hex')
const cloud = !!env.VERCEL
const requestStore = new AsyncLocalStorage()
let pool = null
if (cloud && env.POSTGRES_URL) {
  const connection = new URL(env.POSTGRES_URL)
  connection.searchParams.delete('sslmode')
  connection.searchParams.delete('sslrootcert')
  const ca = readFileSync(new URL('./supabase-ca.crt', import.meta.url), 'utf8')
  pool = new pg.Pool({
    connectionString: connection.toString(),
    ssl: { ca, rejectUnauthorized: true },
    max: 1,
  })
}
if (cloud && !pool) throw Error('POSTGRES_URL is required')
if (!cloud) mkdirSync(dir + '/uploads', { recursive: true })
const keyfile = dir + '/admin.txt'
if (!cloud && !env.ADMIN_PASSWORD && !existsSync(keyfile))
  writeFileSync(keyfile, id().slice(0, 22), { mode: 0o600 })
const adminPassword = env.ADMIN_PASSWORD || (cloud ? '' : readFileSync(keyfile, 'utf8').trim())
if (adminPassword && adminPassword.length < 8) throw Error('ADMIN_PASSWORD must have at least 8 characters')
const db = cloud ? null : new DatabaseSync(dir + '/maison.db')
db?.exec(
  'PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS store (key TEXT PRIMARY KEY, value TEXT NOT NULL)',
)
const read = db?.prepare('SELECT value FROM store WHERE key=?'),
  write = db?.prepare('INSERT OR REPLACE INTO store VALUES(?,?)')
function get(k, d) {
  if (cloud) return requestStore.getStore().values.get(k) ?? d
  const row = read.get(k)
  return row ? JSON.parse(row.value) : d
}
function put(k, v) {
  if (cloud) {
    requestStore.getStore().values.set(k, v)
    requestStore.getStore().dirty.add(k)
    return
  }
  write.run(k, JSON.stringify(v))
}
async function transaction(fn) {
  if (!cloud) return fn()
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query('SELECT id FROM maison_private.mutex WHERE id=1 FOR UPDATE')
    const data = await client.query('SELECT key,value FROM maison_private.store')
    const store = {
      values: new Map(data.rows.map((row) => [row.key, row.value])),
      dirty: new Set(),
      after: [],
    }
    const result = await requestStore.run(store, fn)
    for (const key of store.dirty) {
      if (store.values.get(key) === null) {
        await client.query('DELETE FROM maison_private.store WHERE key=$1', [key])
        continue
      }
      await client.query(
        'INSERT INTO maison_private.store (key,value) VALUES ($1,$2::jsonb) ON CONFLICT (key) DO UPDATE SET value=excluded.value',
        [key, JSON.stringify(store.values.get(key))],
      )
    }
    await client.query('COMMIT')
    for (const callback of store.after) await callback()
    return result
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    throw error
  } finally {
    client.release()
  }
}
const config = () => ({ ...initial, ...get('config', {}) }),
  records = () => get('bookings', [])
const check = (ok, code = 'invalid') => {
  if (!ok) throw Object.assign(Error(code), { publicCode: code })
}
const date = (d) => DateTime.fromISO(d, { zone }),
  minute = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5))
const overlaps = (a, b, c, d) => a < d && b > c
const live = (b) => b.status === 'reserved' || (b.status === 'pending' && b.expires > Date.now())
function catalog(c, p) {
  const s = c.services.find((s) => s.id === p.service && s.active && !s.extra)
  check(s, 'service')
  const items = [s, ...c.services.filter((a) => a.active && a.extra && p.extras?.includes(a.id))]
  return {
    name: langs.map((l) => items.map((a) => translate(l)(a.name)).join(' + ')).join('|'),
    duration: items.reduce((a, b) => a + b.duration, 0),
    price: items.reduce((a, b) => a + b.price, 0),
    payment: s.payment,
    amount: s.amount || 0,
  }
}
function slots(c, bs, p, external) {
  check(
    !p.extras ||
      (Array.isArray(p.extras) &&
        p.extras.length <= 100 &&
        p.extras.every((x) => typeof x === 'string' && x.length < 100)),
  )
  const { duration } = catalog(c, p)
  check(c.staff.includes(p.staff) && /^\d{4}-\d\d-\d\d$/.test(p.date))
  const day = date(p.date),
    today = now()
  check(day.isValid && day >= today.startOf('day') && day <= today.plus({ days: 180 }))
  const taken = bs.filter(
    (b) => live(b) && b.demo === c.demo && b.staff === p.staff && b.date === p.date && b.id !== p.skip,
  )
  const result = new Set()
  for (const range of c.hours[day.weekday % 7].split(',').filter(Boolean)) {
    const [start, end] = range.split('-').map(minute)
    for (let m = start; m + duration <= end; m += 15) {
      const until = m + duration,
        from = day.startOf('day').set({ hour: Math.floor(m / 60), minute: m % 60 })
      if (from <= today.plus({ minutes: 15 })) continue
      if (
        c.blocks.some(
          (b) =>
            b.start <= p.date &&
            p.date <= b.end &&
            (!b.staff || b.staff === p.staff) &&
            overlaps(m, until, minute(b.from), minute(b.to)),
        )
      )
        continue
      if (taken.some((b) => overlaps(m, until + c.gap, minute(b.time), minute(b.time) + b.duration + c.gap)))
        continue
      if (external.some((e) => e.id !== p.skip && overlaps(+from, +from + duration * 60000, e.start, e.end)))
        continue
      result.add(from.toFormat('HH:mm'))
    }
  }
  return [...result].sort()
}
function visible(c) {
  const {
    services,
    palette,
    staff,
    gallery,
    demo,
    threshold,
    reward,
    policy,
    offers,
    activeShapes,
    activeFinishes,
    hours,
  } = c
  return {
    services: services.filter((s) => s.active),
    palette,
    staff,
    gallery,
    demo,
    threshold,
    reward,
    policy,
    offers,
    activeShapes,
    activeFinishes,
    hours,
    today: now().toISODate(),
    clock: now().toFormat('HH:mm'),
    reviews: records()
      .filter((b) => b.demo === c.demo && b.approved && b.review)
      .map((b) => ({ text: b.review, rating: b.rating, author: b.client.split(' ')[0] })),
  }
}
const limited = new Map()
const clean = (s, n = 120) =>
  String(s || '')
    .trim()
    .slice(0, n)
const validMail = (m) => /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(m)
const validLook = (l) =>
  l &&
  JSON.stringify(l).length < 500 &&
  Array.isArray(l.c) &&
  l.c.length === 5 &&
  l.c.every((v) => /^#[\da-f]{6}$/i.test(v)) &&
  ['skin', 'size', 'shape', 'finish', 'ring'].every(
    (k, i) => Number.isInteger(l[k]) && l[k] >= 0 && l[k] < [5, 3, 5, 6, 3][i],
  )
const hash = (pass, salt) => scryptSync(pass, salt, 64).toString('hex')
function session(req) {
  const token = req.headers.cookie?.match(/(?:^|; )maison=([a-f0-9]+)/)?.[1],
    s = get('sid:' + token)
  return { token, user: s?.expires > Date.now() ? s.user : null }
}
const safe = (b) => {
  const { secret, ...data } = b
  return data
}
function trigger(b, type) {
  if (b.demo) return
  if (cloud) {
    requestStore.getStore().after.push(async () => {
      try {
        if (type !== 'reminder') await updateGoogle(b, type)
        await notify(b, type)
      } catch {
        console.error('Notification failed', b.id)
      }
    })
    return
  }
  if (type !== 'reminder') updateGoogle(b, type).catch(() => console.error('Google sync failed', b.id))
  notify(b, type)
    .then((ok) => {
      if (ok) {
        const list = records(),
          row = list.find((r) => r.id === b.id)
        if (row && row.time === b.time && row.date === b.date) {
          row[type === 'reminder' ? 'reminded' : 'emailed'] = true
          put('bookings', list)
        }
      }
    })
    .catch(() => console.error('SMTP failed', b.id))
}
async function api(action, p, req, res) {
  const { token, user } = session(req),
    admin = user === '@admin'
  const email = clean(p.email, 180).toLowerCase(),
    pass = String(p.password || '')
  const cookie = (v) =>
    res.setHeader(
      'Set-Cookie',
      'maison=' +
        v +
        '; HttpOnly; SameSite=Lax; Path=/; Max-Age=' +
        (v ? 604800 : 0) +
        (cloud || env.PUBLIC_URL?.startsWith('https') ? '; Secure' : ''),
    )
  if (action === 'register' || action === 'login' || action === 'admin') {
    check(pass.length <= 256)
    let account = get('account:' + email)
    if (action === 'register') {
      check(validMail(email) && pass.length >= 8 && clean(p.client))
      check(!account, 'exists')
      const salt = id()
      account = {
        salt,
        hash: hash(pass, salt),
        client: clean(p.client),
        email,
        favorites: [],
        consent: !!p.consent,
      }
      put('account:' + email, account)
    } else if (action === 'admin')
      check(
        adminPassword.length >= 8 &&
          pass.length > 0 &&
          timingSafeEqual(
            Buffer.from(hash(pass, 'admin'), 'hex'),
            Buffer.from(hash(adminPassword, 'admin'), 'hex'),
          ),
        'auth',
      )
    else check(account && hash(pass, account.salt) === account.hash, 'auth')
    const sid = id()
    put('sid:' + sid, { user: action === 'admin' ? '@admin' : email, expires: Date.now() + 604800000 })
    cookie(sid)
    return {}
  }
  if (action === 'logout') {
    if (token) put('sid:' + token, null)
    cookie('')
    return {}
  }
  const account = user && !admin ? get('account:' + user) : null
  if (action === 'favorite' || action === 'consent') {
    check(account, 'auth')
    if (action === 'consent') account.consent = !!p.consent
    else {
      check(validLook(p.look))
      account.favorites = account.favorites.filter((l) => JSON.stringify(l) !== JSON.stringify(p.look))
      if (!p.remove) account.favorites.unshift(p.look)
      account.favorites = account.favorites.slice(0, 60)
    }
    put('account:' + user, account)
    return {}
  }
  if (action === 'state') {
    const c = config()
    return {
      config: visible(c),
      admin,
      profile: account
        ? {
            email: user,
            client: account.client,
            favorites: account.favorites,
            consent: account.consent,
            bookings: records()
              .filter((b) => b.user === user && b.demo === c.demo)
              .map(safe),
          }
        : null,
    }
  }
  if (action === 'dashboard') {
    check(admin, 'auth')
    return { config: config(), bookings: records().map(safe), wait: get('wait', []), integrations }
  }
  if (action === 'upload') {
    check(admin, 'auth')
    const match = p.image?.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/)
    check(match)
    const path = (cloud ? '/api/image/' : '/uploads/') + id() + '.' + match[1]
    if (cloud) put('image:' + path, { type: 'image/' + match[1], data: match[2] })
    else writeFileSync(dir + path, Buffer.from(match[2], 'base64'))
    return { path }
  }
  if (action === 'settings') {
    check(admin, 'auth')
    const c = p.config
    check(c.revision === config().revision, 'stale')
    check(
      c.staff.length &&
        c.staff.every((x) => x.trim()) &&
        c.palette.length &&
        c.palette.every((x) => /^#[\da-f]{6}$/i.test(x[1])) &&
        c.activeShapes.length &&
        c.activeFinishes.length,
    )
    check(
      c.hours.length === 7 &&
        c.hours.every(
          (h) =>
            !h ||
            h
              .split(',')
              .every(
                (r) =>
                  /^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/.test(r) &&
                  minute(r) < minute(r.split('-')[1]),
              ),
        ),
    )
    check(c.gap >= 0 && c.gap <= 180 && c.threshold >= 1 && c.reward >= 0 && c.reward <= 100)
    check(
      c.services.some((s) => s.active && !s.extra) &&
        c.services.every(
          (s) =>
            s.name &&
            s.price >= 0 &&
            s.duration >= 5 &&
            Number.isInteger(s.duration) &&
            Number.isFinite(s.price) &&
            (['onsite', undefined].includes(s.payment) ||
              (integrations.stripe &&
                ['fixed', 'percent', 'full'].includes(s.payment) &&
                (s.payment === 'full' || s.amount > 0))),
        ),
      'service',
    )
    check(
      c.coupons.every((a) => a.code && a.percent >= 0 && a.percent <= 100) &&
        c.expenses.every((a) => a.price >= 0) &&
        new Set(c.staff).size === c.staff.length,
    )
    check(c.blocks.every((b) => b.start <= b.end && b.from < b.to))
    check(!records().some((b) => live(b) && b.demo === c.demo && !c.staff.includes(b.staff)), 'staff')
    c.revision = id()
    put('config', c)
    return {}
  }
  if (action === 'wait') {
    check(
      validMail(email) &&
        clean(p.client) &&
        clean(p.phone) &&
        typeof p.date === 'string' &&
        config().staff.includes(p.staff),
    )
    const c = config(),
      list = get('wait', [])
    check(typeof p.date === 'string' && /^\d{4}-\d\d-\d\d$/.test(p.date) && date(p.date).isValid)
    list.push({
      id: id(),
      date: p.date,
      service: catalog(c, p).name,
      staff: p.staff,
      client: clean(p.client),
      phone: clean(p.phone),
      email,
      demo: c.demo,
    })
    put('wait', list)
    return {}
  }
  if (action === 'unwait') {
    check(admin, 'auth')
    put(
      'wait',
      get('wait', []).filter((w) => w.id !== p.id),
    )
    return {}
  }
  if (action === 'payment') {
    const row = records().find((b) => b.id === p.id && b.secret === p.secret)
    check(row, 'auth')
    if (row.status === 'pending' && (await verified(row))) {
      const list = records(),
        b = list.find((x) => x.id === row.id)
      if (b.status === 'pending') {
        check(live(b), 'expired')
        b.status = 'reserved'
        b.deposit = b.due
        put('bookings', list)
        trigger(b, 'confirm')
      }
    }
    return {}
  }
  const scheduling = ['slots', 'reserve', 'move'].includes(action)
  if (scheduling)
    check(typeof p.date === 'string' && /^\d{4}-\d\d-\d\d$/.test(p.date) && date(p.date).isValid)
  const external = scheduling && !config().demo ? await busy(p.date) : []
  // All conflict checks and the corresponding write run synchronously in this single Node process.
  const c = config(),
    bs = records(),
    b = bs.find((r) => r.id === p.id)
  const owner = b && (admin || (account && b.user === user) || b.secret === p.secret)
  if (action === 'slots') return { slots: slots(c, bs, { ...p, skip: owner ? b.id : null }, external) }
  if (action === 'reserve') {
    const client = clean(p.client),
      phone = clean(p.phone, 40)
    check(
      client &&
        validMail(email) &&
        (!account || email === user) &&
        phone.replace(/\D/g, '').length >= 8 &&
        (!p.look || validLook(p.look)) &&
        p.demo === c.demo,
    )
    check(slots(c, bs, { ...p, skip: null }, external).includes(p.time), 'taken')
    const s = catalog(c, p),
      coupon = c.coupons.find(
        (x) =>
          x.code &&
          x.code.toUpperCase() === clean(p.code).toUpperCase() &&
          (!x.end || x.end >= now().toISODate()),
      )
    if (p.code) check(coupon, 'coupon')
    const history = account ? bs.filter((x) => x.user === user && x.demo === c.demo) : []
    const loyalty =
      history.filter((x) => x.status === 'done').length >=
      c.threshold *
        (1 +
          history.filter((x) => x.loyalty && x.status !== 'cancelled' && (x.status !== 'pending' || live(x)))
            .length)
    const discount = loyalty ? c.reward : coupon?.percent || 0
    s.price = Math.max(0, Math.round(s.price * (100 - discount)) / 100)
    const due =
      c.demo || !integrations.stripe
        ? 0
        : Math.min(
            s.price,
            Math.round(
              100 * ({ fixed: s.amount, percent: (s.price * s.amount) / 100, full: s.price }[s.payment] || 0),
            ) / 100,
          )
    const row = {
      ...s,
      id: id().slice(0, 24),
      secret: id(),
      user: account ? user : null,
      client,
      phone,
      email,
      date: p.date,
      time: p.time,
      staff: p.staff,
      service: p.service,
      extras: p.extras || [],
      lang: langs.includes(p.lang) ? p.lang : 'fr',
      look: p.look,
      style: describe(p.look, c.palette, translate('fr')),
      status: due ? 'pending' : 'reserved',
      demo: c.demo,
      loyalty,
      due,
      discount,
      expires: Date.now() + 32 * 60000,
    }
    bs.push(row)
    put('bookings', bs)
    if (due) {
      try {
        const pay = await checkout(row)
        const list = records()
        Object.assign(
          list.find((x) => x.id === row.id),
          { stripe: pay.id },
        )
        put('bookings', list)
        return { redirect: pay.url }
      } catch {
        put(
          'bookings',
          records().filter((x) => x.id !== row.id),
        )
        check(false, 'payment')
      }
    }
    trigger(row, 'confirm')
    return row
  }
  check(owner, 'auth')
  if (action === 'details') return safe(b)
  const future = date(b.date + 'T' + b.time) > now()
  if (action === 'move') {
    check(b.status === 'reserved' && (future || admin) && b.demo === c.demo)
    check(
      slots(c, bs, { ...p, service: b.service, extras: b.extras, skip: b.id }, external).includes(p.time),
      'taken',
    )
    check(catalog(c, b).duration === b.duration, 'service')
    Object.assign(b, { date: p.date, time: p.time, staff: p.staff, reminded: false, emailed: false })
  } else if (action === 'cancel') {
    check((future || admin) && b.status === 'reserved')
    b.status = 'cancelled'
  } else if (action === 'review') {
    check(
      b.status === 'done' && clean(p.text) && Number.isInteger(+p.rating) && p.rating >= 1 && p.rating <= 5,
    )
    Object.assign(b, { review: clean(p.text, 600), rating: +p.rating, approved: false })
  } else if (action === 'approve') {
    check(admin)
    b.approved = !b.approved
  } else if (action === 'done') {
    check(admin && b.status === 'reserved')
    b.status = 'done'
    b.paid = p.paid || 'Espèces'
  } else if (action === 'claim') {
    check(account && p.secret === b.secret && !b.user && user === b.email)
    b.user = user
  } else check(false)
  put('bookings', bs)
  if (['cancel', 'move'].includes(action)) trigger(b, action)
  return safe(b)
}
// Reconcile Stripe payments even if the client closes the checkout tab.
if (!cloud && integrations.stripe)
  setInterval(async () => {
    for (const b of records().filter((r) => r.status === 'pending' && r.stripe && live(r))) {
      try {
        await api('payment', { id: b.id, secret: b.secret }, { headers: {} }, null)
      } catch {
        console.error('Pending checkout', b.id)
      }
    }
  }, 30000).unref()
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
}
const app = http.createServer(async (req, res) => {
  try {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; frame-ancestors 'none'; base-uri 'none'",
    )
    const path = new URL(req.url, 'http://localhost').pathname
    if (cloud && path.startsWith('/api/image/')) {
      const image = await transaction(() => get('image:' + path, null))
      check(req.method === 'GET' && image && /^image\/(jpeg|png|webp)$/.test(image.type))
      res.setHeader('Content-Type', image.type)
      res.end(Buffer.from(image.data, 'base64'))
      return
    }
    if (path.startsWith('/api/')) {
      res.setHeader('Content-Type', 'application/json')
      res.setHeader('Cache-Control', 'no-store')
      check(
        req.method === 'POST' &&
          req.headers['content-type'] === 'application/json' &&
          (!req.headers.origin || new URL(req.headers.origin).host === req.headers.host),
      )
      const action = path.slice(5)
      const login = ['login', 'admin', 'register'].includes(action),
        key = req.socket.remoteAddress + login
      const counter = limited.get(key) || { start: Date.now(), count: 0 }
      if (Date.now() - counter.start > 60000) {
        counter.start = Date.now()
        counter.count = 0
      }
      limited.set(key, counter)
      check(++counter.count <= (login ? 15 : 400), 'limit')
      let raw = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        raw += chunk
        check(raw.length < (action === 'upload' ? 7000000 : 250000))
      }
      const payload = req.body && typeof req.body === 'object' ? req.body : JSON.parse(raw)
      res.end(
        JSON.stringify(
          await transaction(() => {
            if (cloud && login) {
              const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '')
                .split(',')[0]
                .trim()
              const bucket = Math.floor(Date.now() / 60000)
              const rateKey = 'rate:' + ip + ':' + bucket
              const attempts = get(rateKey, 0) + 1
              put(rateKey, attempts)
              if (bucket % 5 === 0) {
                for (const key of requestStore.getStore().values.keys()) {
                  if (key.startsWith('rate:') && Number(key.slice(key.lastIndexOf(':') + 1)) < bucket - 1)
                    put(key, null)
                }
              }
              check(attempts <= 15, 'limit')
            }
            return api(action, payload, req, res)
          }),
        ),
      )
      return
    }
    const base = path.startsWith('/uploads/') ? dir + '/uploads' : resolve('dist')
    const file = resolve(base, path === '/' ? 'index.html' : path.slice(base === dir + '/uploads' ? 9 : 1))
    check(file.startsWith(resolve(base) + sep) && mime[extname(file)] && existsSync(file))
    res.setHeader('Content-Type', mime[extname(file)])
    createReadStream(file)
      .on('error', () => res.destroy())
      .pipe(res)
  } catch (e) {
    if (!e.publicCode) console.error(e.message)
    res.writeHead(400)
    res.end(JSON.stringify({ error: e.publicCode || 'invalid' }))
  }
})
if (!cloud)
  app.listen(Number(env.PORT || 4173), env.HOST || '127.0.0.1', () =>
    console.log('Maison · http://localhost:' + app.address().port),
  )
if (!cloud)
  setInterval(() => {
    for (const b of records()) {
      if (b.demo || b.status !== 'reserved' || b.reminded) continue
      const hours = date(b.date + 'T' + b.time).diff(now(), 'hours').hours
      if (hours > 0 && hours <= 24) trigger(b, 'reminder')
    }
  }, 300000).unref()
export default app
