import { DateTime } from 'luxon'
import { translate, address, maps, price } from './src/data.js'
const e = process.env,
  zone = 'Europe/Paris',
  calendarId = e.GOOGLE_CALENDAR || 'primary'
export const integrations = {
  google: !!(e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET && e.GOOGLE_REFRESH_TOKEN),
  mail: !!(e.SMTP_HOST && e.MAIL_FROM && e.PUBLIC_URL),
  // Cloud checkout needs a verified webhook and reliable reconciliation before activation.
  stripe: !e.VERCEL && !!(e.STRIPE_SECRET_KEY && e.PUBLIC_URL),
}
async function calendar() {
  const { google } = await import('googleapis')
  const auth = new google.auth.OAuth2(e.GOOGLE_CLIENT_ID, e.GOOGLE_CLIENT_SECRET)
  auth.setCredentials({ refresh_token: e.GOOGLE_REFRESH_TOKEN })
  return google.calendar({ version: 'v3', auth })
}
const start = (b) => DateTime.fromISO(b.date + 'T' + b.time, { zone })
export async function busy(day) {
  if (!integrations.google) return []
  const from = DateTime.fromISO(day, { zone })
  const remote = await calendar(),
    result = []
  let pageToken
  do {
    const { data } = await remote.events.list({
      calendarId,
      singleEvents: true,
      timeMin: from.toISO(),
      timeMax: from.plus({ days: 1 }).toISO(),
      pageToken,
    })
    const ms = (t) => +DateTime.fromISO(t.dateTime || t.date, { zone })
    for (const a of data.items)
      if (a.status !== 'cancelled' && a.transparency !== 'transparent')
        result.push({ start: ms(a.start), end: ms(a.end), id: a.extendedProperties?.private?.maison })
    pageToken = data.nextPageToken
  } while (pageToken)
  return result
}
export async function updateGoogle(b, type) {
  if (!integrations.google) return
  const g = await calendar(),
    eventId = 'ab' + b.id
  if (type === 'cancel') return g.events.delete({ calendarId, eventId })
  const requestBody = {
    summary: b.client + ' · ' + translate('fr')(b.name),
    location: address,
    description: b.phone + ' · ' + b.style,
    start: { dateTime: start(b).toISO() },
    end: { dateTime: start(b).plus({ minutes: b.duration }).toISO() },
    extendedProperties: { private: { maison: b.id } },
  }
  if (type === 'move') return g.events.update({ calendarId, eventId, requestBody })
  return g.events.insert({ calendarId, requestBody: { ...requestBody, id: eventId } })
}
const manage = (b) => e.PUBLIC_URL + '/#rdv/' + b.id + '/' + b.secret
export async function notify(b, type) {
  if (!integrations.mail) return false
  const t = translate(b.lang),
    smtp = (await import('nodemailer')).default
  const mail = smtp.createTransport({
    host: e.SMTP_HOST,
    port: +(e.SMTP_PORT || 587),
    secure: e.SMTP_PORT === '465',
    requireTLS: e.SMTP_PORT !== '465',
    auth: e.SMTP_USER ? { user: e.SMTP_USER, pass: e.SMTP_PASSWORD } : undefined,
  })
  const subject = t(
    {
      confirm: 'Rendez-vous confirmé|Reserva confirmada|Booking confirmed|Reserva confirmada',
      move: 'Nouvel horaire|Horário alterado|Rescheduled|Nuevo horario',
      cancel: 'Rendez-vous annulé|Reserva cancelada|Booking cancelled|Reserva cancelada',
      reminder: 'Rappel de rendez-vous|Lembrete de agendamento|Appointment reminder|Recordatorio de cita',
    }[type],
  )
  await mail.sendMail({
    from: e.MAIL_FROM,
    to: b.email,
    subject: 'Maison Jake Souza · ' + subject,
    text: [
      subject,
      b.client,
      t(b.name),
      start(b).setLocale(b.lang).toFormat('dd LLL yyyy · HH:mm') + ' (Paris)',
      b.style,
      price(b.price),
      address,
      maps,
      manage(b),
    ].join('\n'),
  })
  return true
}
async function stripe() {
  return new (await import('stripe')).default(e.STRIPE_SECRET_KEY)
}
export async function checkout(b) {
  return (await stripe()).checkout.sessions.create({
    mode: 'payment',
    customer_email: b.email,
    client_reference_id: b.id,
    expires_at: Math.floor(Date.now() / 1000) + 1860,
    success_url: manage(b),
    cancel_url: e.PUBLIC_URL,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: 'eur',
          unit_amount: Math.round(b.due * 100),
          product_data: { name: translate(b.lang)(b.name) },
        },
      },
    ],
  })
}
export async function verified(b) {
  const s = await (await stripe()).checkout.sessions.retrieve(b.stripe)
  return (
    s.payment_status === 'paid' &&
    s.client_reference_id === b.id &&
    s.amount_total === Math.round(b.due * 100)
  )
}
