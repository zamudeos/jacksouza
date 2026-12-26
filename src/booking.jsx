import React, { useEffect, useState } from 'react'
import { DateTime } from 'luxon'
import { I, api, Demo, saveFile } from './ui'
import { address, maps, price, describe, dayLabel, bookLabel, wa } from './data'
const labels = {
  name: 'Nom complet|Nome completo|Full name|Nombre completo',
  phone: 'Téléphone|Telefone|Phone|Teléfono',
  pass: 'Mot de passe|Senha|Password|Contraseña',
  login: 'Connexion|Entrar|Log in|Iniciar sesión',
  register: 'Créer un compte|Criar conta|Create account|Crear cuenta',
  next: 'Continuer|Continuar|Continue|Continuar',
  prev: 'Retour|Voltar|Back|Volver',
  change: 'Modifier|Reagendar|Reschedule|Reprogramar',
  cancel: 'Annuler|Cancelar|Cancel|Cancelar',
  confirm: 'Confirmer|Confirmar|Confirm|Confirmar',
  onsite: 'Paiement sur place|Pagamento presencial|Pay in person|Pago presencial',
  wait: 'Liste d’attente|Lista de espera|Waiting list|Lista de espera',
  save: 'Enregistrer|Salvar|Save|Guardar',
  service: 'Prestation|Serviço|Service|Servicio',
  date: 'Date et heure|Data e hora|Date and time|Fecha y hora',
  contact: 'Coordonnées|Contato|Contact|Contacto',
  reserved: 'Rendez-vous confirmé|Reserva confirmada|Booking confirmed|Reserva confirmada',
  done: 'Terminé|Concluído|Completed|Finalizado',
  cancelled: 'Annulé|Cancelado|Cancelled|Cancelado',
  pending: 'En attente|Pendente|Pending|Pendiente',
  offers: 'Recevoir les offres|Receber ofertas|Receive offers|Recibir ofertas',
}
const title = (t, k) => t(labels[k])
function Summary({ b, t, lang }) {
  return (
    <div className="summary">
      <strong>
        {t(b.name)} · {price(b.price)}
      </strong>
      <p>
        {dayLabel(b.date, lang)} · {b.time} (Paris) · {b.duration} min
      </p>
      {b.staff}
    </div>
  )
}
export function Booking({ t, c, lang, profile, run, error, arg, open, refresh }) {
  const { look, moving } = arg
  const [step, S] = useState(arg.service ? 1 : 0),
    [service, H] = useState(arg.service || c.services.find((s) => !s.extra).id),
    [extras, E] = useState(moving?.extras || []),
    [staff, J] = useState(moving?.staff || c.staff[0])
  const [date, D] = useState(c.today),
    [slots, Q] = useState([]),
    [time, T] = useState(''),
    [busy, B] = useState(false),
    [wait, W] = useState(false),
    [lookOn, U] = useState(!!look)
  useEffect(() => {
    document.querySelector('dialog')?.scrollTo(0, 0)
  }, [step])
  const base = c.services.find((s) => s.id === service)
  const items = [base, ...c.services.filter((a) => a.extra && extras.includes(a.id))].filter(Boolean)
  const total = items.reduce((a, s) => a + s.price, 0),
    duration = items.reduce((a, s) => a + s.duration, 0)
  const params = { service, extras, staff, date, id: moving?.id, secret: moving?.secret }
  const times = () => api('slots', params)
  useEffect(() => {
    if (step !== 1) return
    let active = true
    Q(null)
    T('')
    W(false)
    times()
      .then((r) => {
        if (active) Q(r.slots)
      })
      .catch((e) => {
        if (active) {
          error(e)
          Q([])
        }
      })
    return () => (active = false)
  }, [date, service, staff, step, extras])
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    const fields = Object.fromEntries(new FormData(e.target))
    B(true)
    try {
      const result = await api(moving ? 'move' : wait ? 'wait' : 'reserve', {
        ...fields,
        ...params,
        time,
        look: lookOn ? look : null,
        lang,
        demo: c.demo,
      })
      if (result.redirect) {
        location.href = result.redirect
        return
      }
      await refresh()
      if (wait) S(3)
      else {
        const row = { ...result, secret: result.secret || moving?.secret }
        if (row.secret && !profile) {
          const saved = JSON.parse(localStorage.tickets || '{}')
          saved[row.id] = row.secret
          localStorage.tickets = JSON.stringify(saved)
        }
        open('ticket', row)
      }
    } catch (err) {
      error(err)
      if (err.message === 'taken') S(1)
    } finally {
      B(false)
    }
  }
  const days = Array.from({ length: 7 }, (_, i) => DateTime.fromISO(date).plus({ days: i }).toISODate())
  const limit = DateTime.fromISO(c.today).plus({ days: 180 }).toISODate()
  if (step === 3)
    return (
      <>
        <h2>{title(t, 'wait')}</h2>
        <p>
          {t('Demande enregistrée|Solicitação registrada|Request saved|Solicitud registrada')} · {date}
        </p>
      </>
    )
  return (
    <>
      <div className="eyebrow">Maison Jake Souza · 0{step + 1} / 03</div>
      <h2>{title(t, ['service', 'date', 'contact'][step])}</h2>
      {c.demo && <Demo t={t} />}
      {step === 0 ? (
        <>
          <div className="choices">
            {c.services
              .filter((s) => !s.extra)
              .map((s) => (
                <button key={s.id} aria-pressed={s.id === service} onClick={() => H(s.id)}>
                  <div>
                    {t(s.name)}
                    <small>{s.duration} min</small>
                  </div>
                  {price(s.price)}
                </button>
              ))}
          </div>
          {c.services
            .filter((s) => s.extra)
            .map((s) => (
              <label key={s.id} className="check">
                <input
                  type="checkbox"
                  checked={extras.includes(s.id)}
                  onChange={() =>
                    E(extras.includes(s.id) ? extras.filter((x) => x !== s.id) : [...extras, s.id])
                  }
                />
                {t(s.name)} · + {price(s.price)} · {s.duration} min
              </label>
            ))}
          {look && (
            <label className="check">
              <input type="checkbox" checked={lookOn} onChange={() => U(!lookOn)} />
              {describe(look, c.palette, t)}
            </label>
          )}
        </>
      ) : step === 1 ? (
        <>
          <div className="row spread">
            <strong>
              {t(base?.name)} · {duration} min
            </strong>
            {c.staff.length > 1 && (
              <select value={staff} onChange={(e) => J(e.target.value)}>
                {c.staff.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            )}
          </div>
          <input
            aria-label={title(t, 'date')}
            type="date"
            min={c.today}
            max={limit}
            value={date}
            onChange={(e) => {
              if (e.target.value >= c.today && e.target.value <= limit) D(e.target.value)
            }}
          />
          <div className="days">
            {days.map((d) => (
              <button key={d} disabled={d > limit} aria-pressed={d === date} onClick={() => D(d)}>
                {dayLabel(d, lang, { weekday: 'short' })}
                <b>{+d.slice(-2)}</b>
              </button>
            ))}
          </div>
          <p>{t('Heure de Paris|Horário de Paris|Paris time|Hora de París')}</p>
          <div className="row times">
            {slots === null
              ? '…'
              : slots.length
                ? slots.map((s) => (
                    <button
                      className="chip"
                      key={s}
                      onClick={() => {
                        T(s)
                        W(false)
                      }}
                      aria-pressed={s === time}
                    >
                      {s}
                    </button>
                  ))
                : t('Aucun créneau ce jour|Sem horários neste dia|No times this day|Sin horarios este día')}
          </div>
          {!moving && (
            <button
              className="textlink"
              onClick={() => {
                W(true)
                S(2)
              }}
            >
              {title(t, 'wait')} <I n="ArrowRight" />
            </button>
          )}
        </>
      ) : (
        <form id="reserve" onSubmit={submit}>
          <Summary
            {...{ lang, t }}
            b={{
              name: items.map((s) => t(s.name)).join(' + '),
              price: moving?.price ?? total,
              date,
              time: wait ? title(t, 'wait') : time,
              duration,
              staff,
            }}
          />
          {lookOn && <p>{describe(look, c.palette, t)}</p>}
          {!moving && (
            <>
              <label>
                {title(t, 'name')}
                <input name="client" required defaultValue={profile?.client} autoComplete="name" />
              </label>
              <label>
                E-mail
                <input
                  type="email"
                  name="email"
                  required
                  readOnly={!!profile}
                  defaultValue={profile?.email}
                  autoComplete="email"
                />
              </label>
              <label>
                {title(t, 'phone')}
                <input name="phone" type="tel" required minLength={8} autoComplete="tel" />
              </label>
              {!wait && (
                <input
                  name="code"
                  placeholder={t('Code promo · facultatif|Cupom opcional|Optional promo code|Cupón opcional')}
                />
              )}
            </>
          )}
          <p>
            {base?.payment === 'onsite' || c.demo
              ? title(t, 'onsite')
              : t('Paiement en ligne|Pagamento online|Online payment|Pago en línea')}{' '}
            · {address}
          </p>
          {c.policy && <p>{t(c.policy)}</p>}
        </form>
      )}
      <div className="row spread formfoot">
        {step > 0 && !(moving && step === 1) ? (
          <button onClick={() => S(step - 1)} className="link">
            <I n="ChevronLeft" />
            {title(t, 'prev')}
          </button>
        ) : (
          <strong>{price(moving?.price ?? total)}</strong>
        )}
        {step < 2 ? (
          <button key="next" className="btn" disabled={step === 1 && !time} onClick={() => S(step + 1)}>
            {title(t, 'next')} <I n="ArrowRight" />
          </button>
        ) : (
          <button key="submit" className="btn" type="submit" form="reserve" disabled={busy}>
            {busy ? '…' : title(t, 'confirm')}
            <I n="Check" />
          </button>
        )}
      </div>
      <a
        className="textlink"
        href={wa(
          t(
            'Bonjour Jake, je souhaite réserver|Olá Jake, quero agendar|Hello Jake, I’d like to book|Hola Jake, quiero reservar',
          ) +
            ' · ' +
            t(base?.name) +
            ' · ' +
            describe(look, c.palette, t),
        )}
        target="_blank"
      >
        <I n="MessageCircle" />
        WhatsApp
      </a>
    </>
  )
}
function ics(b, t) {
  const when = DateTime.fromISO(b.date + 'T' + b.time, { zone: 'Europe/Paris' }).toUTC(),
    fmt = "yyyyMMdd'T'HHmmss'Z'"
  const data = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Maison Jake Souza//Booking//FR',
    'BEGIN:VEVENT',
    'UID:' + b.id + '@maison-jake-souza',
    'DTSTAMP:' + DateTime.utc().toFormat(fmt),
    'DTSTART:' + when.toFormat(fmt),
    'DTEND:' + when.plus({ minutes: b.duration }).toFormat(fmt),
    'SUMMARY:Maison Jake Souza - ' + t(b.name),
    'LOCATION:' + address.replaceAll(',', '\\,'),
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  saveFile('data:text/calendar;charset=utf-8,' + encodeURIComponent(data), 'Maison.ics')
}
export function Appointment({ b, t, c, lang, book, open, refresh, run, profile, toast }) {
  const [confirm, Y] = useState(false),
    [review, R] = useState(false),
    [url, U] = useState(false)
  const auth = { id: b.id, secret: b.secret },
    future = b.date > c.today || (b.date === c.today && b.time > c.clock)
  const change = (action, form = {}) =>
    run(async () => {
      const r = await api(action, { ...auth, ...form })
      await refresh()
      open('ticket', { ...r, ...auth })
      Y(false)
      R(false)
    })
  const link = location.origin + '/#rdv/' + b.id + '/' + b.secret
  return (
    <>
      <div className="eyebrow">Maison Jake Souza</div>
      <h2>
        {b.demo && b.status === 'reserved'
          ? t('Simulation enregistrée|Simulação salva|Preview saved|Simulación guardada')
          : title(t, b.status)}
      </h2>
      {b.demo && <Demo t={t} />}
      <Summary {...{ b, t, lang }} />
      {b.look && <p>{describe(b.look, c.palette, t)}</p>}
      <p>
        {b.deposit ? price(b.deposit) : title(t, 'onsite')} {b.discount > 0 && ' · −' + b.discount + '%'}
      </p>
      <a className="textlink" href={maps} target="_blank">
        <I n="MapPin" />
        {address}
      </a>
      {b.status === 'reserved' && future && (
        <>
          <div className="row">
            <button className="chip" onClick={() => ics(b, t)}>
              <I n="CalendarPlus" /> {t('Calendrier|Calendário|Calendar|Calendario')}
            </button>
            <button className="chip" onClick={() => book(b.service, b.look, b)}>
              {title(t, 'change')}
            </button>
            <button className="chip" onClick={() => (confirm ? change('cancel') : Y(true))}>
              {confirm ? title(t, 'confirm') + '?' : title(t, 'cancel')}
            </button>
          </div>
          {b.secret && (
            <>
              <button className="textlink" onClick={() => U(!url)}>
                {t('Lien privé de gestion|Link privado da reserva|Private booking link|Enlace privado')}
              </button>
              {url && <input readOnly value={link} onFocus={(e) => e.target.select()} />}
            </>
          )}
        </>
      )}
      {b.status === 'done' && (
        <>
          {review ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                change('review', Object.fromEntries(new FormData(e.target)))
              }}
            >
              <select name="rating">
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {'★'.repeat(n)}
                  </option>
                ))}
              </select>
              <textarea name="text" required defaultValue={b.review} />
              <button className="btn">{title(t, 'save')}</button>
            </form>
          ) : (
            <button className="chip" onClick={() => R(true)}>
              {t('Avis public|Avaliação pública|Public review|Reseña pública')}
            </button>
          )}{' '}
          <button className="chip" onClick={() => book(b.service, b.look)}>
            {t(bookLabel)}
          </button>
        </>
      )}
      <a
        className="textlink"
        href={wa(
          t('Bonjour Jake|Olá Jake|Hi Jake|Hola Jake') +
            ' · ' +
            t(b.name) +
            ' · ' +
            b.date +
            ' ' +
            b.time +
            ' · ' +
            describe(b.look, c.palette, t),
        )}
        target="_blank"
      >
        <I n="MessageCircle" />
        WhatsApp
      </a>
      {!profile && (
        <button className="textlink" onClick={() => open('account', { claim: b })}>
          Mon Espace Maison <I n="ArrowRight" />
        </button>
      )}
    </>
  )
}
export function Account({
  adminMode,
  t,
  profile,
  c,
  run,
  refresh,
  open,
  close,
  lang,
  tryLook,
  fav,
  modifyFav,
  arg,
}) {
  const [register, G] = useState(false),
    [tickets, K] = useState([])
  useEffect(() => {
    if (!adminMode && !profile)
      Promise.allSettled(
        Object.entries(JSON.parse(localStorage.tickets || '{}')).map(async ([id, secret]) => ({
          ...(await api('details', { id, secret })),
          secret,
        })),
      ).then((list) => K(list.filter((x) => x.value).map((x) => x.value)))
  }, [profile])
  const sign = (e) => {
    e.preventDefault()
    const p = Object.fromEntries(new FormData(e.target))
    run(async () => {
      await api(adminMode ? 'admin' : register ? 'register' : 'login', p)
      if (!adminMode) {
        for (const l of fav) await api('favorite', { look: l })
        const remaining = JSON.parse(localStorage.tickets || '{}')
        for (const row of tickets)
          if (row.secret && row.email === p.email.toLowerCase()) {
            if (!row.user) await api('claim', { id: row.id, secret: row.secret })
            delete remaining[row.id]
          }
        localStorage.tickets = JSON.stringify(remaining)
      }
      await refresh()
    })
  }
  const list = profile?.bookings || tickets,
    points = (profile?.bookings || []).filter((b) => b.status === 'done' && b.demo === c.demo).length
  return (
    <>
      <div className="eyebrow">Maison Jake Souza</div>
      <h2>{adminMode ? 'Administration' : 'Mon Espace Maison'}</h2>
      {adminMode || !profile ? (
        <form onSubmit={sign}>
          {!adminMode && (
            <>
              {register && (
                <label>
                  {title(t, 'name')}
                  <input required name="client" defaultValue={arg.claim?.client} />
                </label>
              )}
              <label>
                E-mail
                <input
                  type="email"
                  name="email"
                  required
                  autoComplete="email"
                  defaultValue={arg.claim?.email}
                />
              </label>
            </>
          )}
          <label>
            {title(t, 'pass')}
            <input
              type="password"
              name="password"
              minLength={8}
              required
              autoComplete={register ? 'new-password' : 'current-password'}
            />
          </label>
          {register && (
            <label className="check">
              <input type="checkbox" name="consent" />
              {title(t, 'offers')}
            </label>
          )}
          <div className="row">
            <button className="btn">{title(t, register ? 'register' : 'login')}</button>
            {!adminMode && (
              <button className="link" type="button" onClick={() => G(!register)}>
                {title(t, register ? 'login' : 'register')}
              </button>
            )}
          </div>
        </form>
      ) : (
        <>
          <div className="row spread">
            <strong>{profile.client}</strong>
            <button
              className="chip"
              onClick={() =>
                run(async () => {
                  await api('logout')
                  await refresh()
                  close()
                })
              }
            >
              <I n="LogOut" />
            </button>
          </div>
          <p>
            {t('Fidélité|Fidelidade|Loyalty|Fidelidad')} · {points} / {c.threshold} · {c.reward}%
          </p>
          <progress value={points % c.threshold} max={c.threshold} />
          <label className="check">
            <input
              type="checkbox"
              checked={profile.consent}
              onChange={(e) =>
                run(async () => {
                  await api('consent', { consent: e.target.checked })
                  await refresh()
                })
              }
            />
            {title(t, 'offers')}
          </label>
          {profile.consent && <p>{t(c.offers)}</p>}
        </>
      )}
      {!adminMode && (
        <>
          {list.length > 0 && (
            <>
              <h3>{t('Mes rendez-vous|Agendamentos|My bookings|Mis citas')}</h3>
              {list
                .slice()
                .reverse()
                .map((b) => (
                  <button className="summary full" key={b.id} onClick={() => open('ticket', b)}>
                    {dayLabel(b.date, lang)} · {b.time} · {t(b.name)} · {title(t, b.status)}
                  </button>
                ))}
            </>
          )}
          <h3>{t('Mes favoris|Meus favoritos|Favourites|Favoritos')}</h3>
          {(profile?.favorites || fav).map((l, i) => (
            <div className="row spread" key={i}>
              <button className="textlink" onClick={() => tryLook(l)}>
                <i className="dot" style={{ background: l.c[1] }} />
                {describe(l, c.palette, t)}
              </button>
              <button onClick={() => modifyFav(l, true)}>
                <I n="Trash2" />
              </button>
            </div>
          ))}
          <button
            className="textlink"
            onClick={() => {
              close()
              setTimeout(() => document.getElementById('studio').scrollIntoView(), 10)
            }}
          >
            <I n="Box" /> {t('Essayage 3D|Provador 3D|3D try-on|Probador 3D')}
          </button>
        </>
      )}
    </>
  )
}
