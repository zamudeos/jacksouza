import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DateTime } from 'luxon'
import { base } from './src/data.js'
test('Maison · agenda, cliente, administração e separação da demonstração', { timeout: 26000 }, async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'maison-test-'))
  const processServer = spawn(process.execPath, ['server.js'], {
    env: {
      ...process.env,
      PORT: '0',
      HOST: '127.0.0.1',
      ADMIN_PASSWORD: 'fakeForTesting',
      DATA_DIR: dir,
      SMTP_HOST: '',
      GOOGLE_CLIENT_ID: '',
      STRIPE_SECRET_KEY: '',
    },
    windowsHide: true,
  })
  t.after(() => processServer.kill())
  processServer.stderr.on('data', (data) => console.error(data.toString()))
  const [line] = await once(processServer.stdout, 'data')
  const origin = 'http://127.0.0.1:' + line.toString().trim().split(':').pop()
  function agent() {
    let cookie = ''
    return async (op, p = {}) => {
      const res = await fetch(origin + '/api/' + op, {
        method: 'POST',
        headers: { cookie, 'content-type': 'application/json' },
        body: JSON.stringify(p),
        signal: AbortSignal.timeout(6000),
      })
      if (res.headers.has('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0]
      return res.json()
    }
  }
  const guest = agent(),
    admin = agent(),
    client = agent()
  const { config: c } = await guest('state')
  assert.equal(c.demo, true)
  const date = DateTime.fromISO(c.today).plus({ weeks: 2 }).startOf('week').toISODate()
  const p = {
    client: 'Client Test',
    phone: '0000000000',
    email: 'client@example.invalid',
    service: '1',
    staff: c.staff[0],
    date,
    extras: ['7'],
    time: '09:00',
    demo: true,
    look: base,
  }
  assert.equal((await guest('dashboard')).error, 'auth')
  const times = async () => (await guest('slots', p)).slots
  assert((await times()).includes('09:00'))
  assert(!(await times()).includes('11:15'))
  const results = await Promise.all([guest('reserve', p), guest('reserve', p)])
  assert.equal(results.filter((a) => a.error === 'taken').length, 1)
  const b = results.find((a) => a.id)
  assert.equal(b.duration, 60)
  assert.equal(b.price, 45)
  assert.equal(b.due, 0)
  assert.equal((await times())[0], '10:15')
  assert.equal((await guest('details', { id: b.id })).error, 'auth')
  const key = { id: b.id, secret: b.secret }
  assert.equal((await guest('move', { ...p, ...key, time: '13:00' })).time, '13:00')
  assert.equal((await times())[0], '09:00')
  assert.equal((await guest('cancel', key)).status, 'cancelled')
  assert.deepEqual(await admin('admin', { password: 'fakeForTesting' }), {})
  const cfg = (await admin('dashboard')).config
  cfg.blocks.push({ start: date, end: date, from: '09:00', to: '11:00' })
  cfg.coupons.push({ code: 'TEST', percent: 10 })
  assert.deepEqual(await admin('settings', { config: cfg }), {})
  assert.equal((await times())[0], '11:00')
  assert.deepEqual(await client('register', { ...p, password: 'clientTestPass' }), {})
  assert.deepEqual(await client('favorite', { look: base }), {})
  const r = await client('reserve', { ...p, time: '13:00', code: 'TEST' })
  assert.equal(r.price, 40.5)
  assert.equal((await client('state')).profile.favorites.length, 1)
  assert.equal((await guest('cancel', { id: r.id })).error, 'auth')
  assert.equal((await admin('done', { id: r.id })).status, 'done')
  await client('review', { id: r.id, rating: 5, text: 'test' })
  await admin('approve', { id: r.id })
  assert.equal((await client('state')).config.reviews.length, 1)
  await guest('reserve', { ...p, time: '14:30' })
  const live = (await admin('dashboard')).config
  live.demo = false
  assert.deepEqual(await admin('settings', { config: live }), {})
  assert.equal((await guest('state')).config.reviews.length, 0)
  assert((await times()).includes('14:30'))
  assert.equal((await guest('reserve', p)).error, 'invalid')
})
