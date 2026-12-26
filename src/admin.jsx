import React, { useEffect, useState } from 'react'
import { DateTime } from 'luxon'
import { api, I } from './ui'
import { photo, price, dayLabel, shapes, finishes, describe } from './data'
const sections = [
  'Tableau de bord|Visão geral|Dashboard|Resumen',
  'Agenda|Agenda|Calendar|Agenda',
  'Clientèle|Clientes|Clients|Clientes',
  'Prestations|Serviços|Services|Servicios',
  'Horaires|Horários|Schedule|Horarios',
  'Stock|Estoque|Stock|Inventario',
  'Finances|Financeiro|Finances|Finanzas',
  'Galerie & 3D|Galeria e 3D|Gallery & 3D|Galería y 3D',
  'Réglages|Configurações|Settings|Ajustes',
]
const sum = (a) => a.reduce((s, b) => s + b.price, 0)
const countBy = (a, k) =>
  Object.entries(
    a.reduce((obj, b) => {
      obj[b[k]] = (obj[b[k]] || 0) + 1
      return obj
    }, Object.create(null)),
  ).sort((a, b) => b[1] - a[1])
export default function Admin({ t, c, lang, run, toast, refresh, close, book }) {
  const [data, A] = useState(null),
    [cfg, C] = useState(null),
    [tab, T] = useState(0),
    [dirty, H] = useState(false),
    [when, D] = useState(c.today),
    [period, P] = useState('day'),
    [query, Q] = useState(''),
    [pay, M] = useState({})
  async function load(reset = false) {
    const r = await api('dashboard')
    A(r)
    if (reset) {
      C(r.config)
      H(false)
    }
  }
  useEffect(() => {
    run(() => load(true))
  }, [])
  if (!data) return <>…</>
  function edit(fn) {
    const next = structuredClone(cfg)
    fn(next)
    C(next)
    H(true)
  }
  const push = (key, item) => () => edit((d) => d[key].push(item))
  const del = (key, i) => (
    <button className="chip" aria-label="×" onClick={() => edit((d) => d[key].splice(i, 1))}>
      <I n="Trash2" size={15} />
    </button>
  )
  const add = (k, item) => (
    <button className="chip" onClick={push(k, item)}>
      <I n="Plus" />
      {t('Ajouter|Adicionar|Add|Añadir')}
    </button>
  )
  const bind = (ref, key, type = 'text') => ({
    type,
    value: ref[key] ?? '',
    onChange: (e) => {
      ref[key] = type === 'number' ? +e.target.value : e.target.value
      C({ ...cfg })
      H(true)
    },
  })
  const field = (ref, k, label, type = 'text') => (
    <label>
      {t(label)}
      <input {...bind(ref, k, type)} />
    </label>
  )
  const check = (ref, k, label) => (
    <label className="check">
      <input
        type="checkbox"
        checked={!!ref[k]}
        onChange={(e) => {
          ref[k] = e.target.checked
          C({ ...cfg })
          H(true)
        }}
      />
      {t(label)}
    </label>
  )
  const upload = (src, cb) => (
    <>
      <img alt="" src={photo(src)} />
      <label>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            const f = e.target.files[0]
            if (!f) return
            const read = new FileReader()
            read.onload = () =>
              run(async () => {
                const r = await api('upload', { image: read.result })
                cb(r.path)
              })
            read.readAsDataURL(f)
          }}
        />
      </label>
    </>
  )
  const action = (a, id, p = {}) =>
    run(async () => {
      await api(a, { id, ...p })
      await load()
      await refresh()
    })
  const all = data.bookings
    .filter((b) => b.demo === data.config.demo)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  const dt = DateTime.fromISO(when),
    from = dt.startOf(period).toISODate(),
    to = dt.endOf(period).toISODate()
  const range = (b) => b.date >= from && b.date <= to,
    rows = all.filter(range),
    done = rows.filter((b) => b.status === 'done'),
    active = rows.filter((b) => b.status === 'reserved')
  const earned = sum(done),
    expenses = sum(cfg.expenses.filter(range)),
    low = cfg.stock.filter((a) => a.qty <= a.min)
  const empty = t('Aucune donnée|Sem registros|No records|Sin registros')
  const bar = Array.from(
    { length: period === 'day' ? 7 : Math.round(dt.endOf(period).diff(dt.startOf(period), 'days').days) },
    (_, i) => {
      const date = period === 'day' ? dt.plus({ days: i }) : dt.startOf(period).plus({ days: i })
      return {
        day: date.day,
        n: all.filter((b) => b.date === date.toISODate() && b.status !== 'cancelled').length,
      }
    },
  )
  const max = Math.max(...bar.map((a) => a.n), 1)
  const periodPicker = (
    <div className="row">
      <input
        type="date"
        style={{ width: 165 }}
        value={when}
        onChange={(e) => e.target.value && D(e.target.value)}
      />
      {['day', 'week', 'month'].map((k, i) => (
        <button className="chip" key={k} aria-pressed={period === k} onClick={() => P(k)}>
          {t(['Jour|Dia|Day|Día', 'Semaine|Semana|Week|Semana', 'Mois|Mês|Month|Mes'][i])}
        </button>
      ))}
      <button className="chip" onClick={() => window.print()}>
        PDF
      </button>
    </div>
  )
  const stats = (
    <div className="stats">
      {[
        [sections[1], active.length],
        ['Prévision|Previsto|Expected|Previsión', price(sum(active))],
        ['Recettes|Receita|Income|Ingresos', price(earned)],
        ['Dépenses|Despesas|Costs|Gastos', price(expenses)],
        ['Solde|Saldo|Balance|Saldo', price(earned - expenses)],
      ].map(([s, v]) => (
        <div key={s}>
          {t(s)}
          <b>{v}</b>
        </div>
      ))}
    </div>
  )
  function record(b) {
    return (
      <div className="record" key={b.id}>
        <div className="row spread">
          <strong>
            {b.date} · {b.time} · {b.client}
          </strong>
          <span>
            {t(b.name)} · {price(b.price)} · {b.staff}
          </span>
        </div>
        <div>
          {b.phone} · {b.email} · {describe(b.look, cfg.palette, t)}
        </div>
        {b.status === 'reserved' ? (
          <div className="row">
            <button className="chip" onClick={() => book(b.service, b.look, b)}>
              {t('Modifier|Alterar|Change|Cambiar')}
            </button>
            <button
              className="chip"
              onClick={() =>
                window.confirm(
                  t(
                    'Annuler ce rendez-vous ?|Cancelar esta reserva?|Cancel this appointment?|¿Cancelar esta cita?',
                  ),
                ) && action('cancel', b.id)
              }
            >
              {t('Annuler|Cancelar|Cancel|Cancelar')}
            </button>
            <select value={pay[b.id] || 'Espèces'} onChange={(e) => M({ ...pay, [b.id]: e.target.value })}>
              <option>Espèces</option>
              <option>Carte</option>
              <option>Pix</option>
              <option>Virement</option>
            </select>
            <button className="chip" onClick={() => action('done', b.id, { paid: pay[b.id] })}>
              {t('Enregistrer le paiement|Registrar pagamento|Record payment|Registrar pago')}
            </button>
          </div>
        ) : (
          <small>{b.paid || b.status}</small>
        )}
        {b.review && (
          <p>
            {b.rating} ★ {b.review}{' '}
            <button className="chip" onClick={() => action('approve', b.id)}>
              {t(b.approved ? 'Masquer|Ocultar|Hide|Ocultar' : 'Publier|Publicar|Publish|Publicar')}
            </button>
          </p>
        )}
      </div>
    )
  }
  return (
    <div className="dash">
      <div className="eyebrow">Maison Jake Souza · {data.config.demo ? 'Demo' : 'Live'}</div>
      <h2>{t(sections[tab])}</h2>
      <div className="tabs">
        {sections.map((s, i) => (
          <button key={i} aria-pressed={tab === i} onClick={() => T(i)}>
            {t(s)}
          </button>
        ))}
      </div>
      {[0, 1, 6].includes(tab) && (
        <>
          {periodPicker}
          {stats}
        </>
      )}
      {tab === 0 && (
        <>
          <h3>{t('Rendez-vous|Reservas|Bookings|Reservas')}</h3>
          <div className="chart">
            {bar.map(({ day, n }, i) => (
              <div key={i} style={{ height: (n / max) * 95 + 1 + '%' }}>
                {n || ''}
                <small>{day}</small>
              </div>
            ))}
          </div>
          {low.length > 0 && (
            <p className="notice">
              {t(sections[5])} ↓ {low.map((x) => x.name).join(', ')}
            </p>
          )}
          <div className="row spread">
            <div>
              <h3>{t(sections[3])}</h3>
              {countBy(
                rows.filter((b) => b.status !== 'cancelled'),
                'name',
              )
                .slice(0, 5)
                .map(([v, n]) => (
                  <p key={v}>
                    {t(v)} · {n}
                  </p>
                ))}
            </div>
            <div>
              <h3>{t('Fidélité|Fidelidade|Loyalty|Fidelidad')}</h3>
              {countBy(
                all.filter((b) => b.status === 'done'),
                'email',
              )
                .slice(0, 5)
                .map(([v, n]) => (
                  <p key={v}>
                    {v} · {n}
                  </p>
                ))}
            </div>
          </div>
          {active.map(record)}
        </>
      )}
      {tab === 1 && (
        <>
          <button className="btn" onClick={() => book()}>
            <I n="Plus" />
            {t('Rendez-vous|Agendamento|Appointment|Cita')}
          </button>
          {rows.length ? rows.map(record) : <p>{empty}</p>}
          <h3>{t('Liste d’attente|Lista de espera|Waitlist|Lista de espera')}</h3>
          {data.wait
            .filter((b) => b.demo === data.config.demo)
            .map((b) => (
              <div className="row" key={b.id}>
                {b.date} · {b.client} · {t(b.service)} · {b.phone} · {b.email}
                <button onClick={() => action('unwait', b.id)}>
                  <I n="Check" />
                </button>
              </div>
            ))}
        </>
      )}
      {tab === 2 && (
        <>
          <input
            value={query}
            placeholder={t('Recherche|Buscar|Search|Buscar')}
            onChange={(e) => Q(e.target.value)}
          />
          {!all.length && empty}
          {countBy(all, 'email').map(([email, n]) => {
            const list = all.filter((b) => b.email === email),
              b = list[0]
            return (
              (email + b.phone + b.client).toLowerCase().includes(query.toLowerCase()) && (
                <details key={email}>
                  <summary>
                    {b.client} · {email} ({n}) {list.some((b) => b.review && !b.approved) && '★'}
                  </summary>
                  {list.map(record)}
                </details>
              )
            )
          })}
        </>
      )}
      {tab === 3 && (
        <>
          <p>FR | PT | EN | ES</p>
          {cfg.services.map((s, i) => (
            <div key={s.id} className="record">
              <div className="row">
                {upload(s.image, (path) => edit((d) => (d.services[i].image = path)))}
                {check(s, 'active', 'Actif|Ativo|Active|Activo')}
                {check(s, 'extra', 'Extra')}
              </div>
              {field(s, 'name', 'Nom|Nome|Name|Nombre')}
              {field(s, 'desc', 'Description|Descrição|Description|Descripción')}
              <div className="row">
                {field(s, 'price', '€', 'number')}
                {field(s, 'duration', 'min', 'number')}
                <select {...bind(s, 'payment')} disabled={!data.integrations.stripe}>
                  <option value="onsite">{t('Sur place|Presencial|In person|Presencial')}</option>
                  <option value="fixed">{t('Acompte|Sinal|Deposit|Señal')} €</option>
                  <option value="percent">%</option>
                  <option value="full">100%</option>
                </select>
                {['fixed', 'percent'].includes(s.payment) && field(s, 'amount', '€ / %', 'number')}
              </div>
            </div>
          ))}
          {add('services', {
            id: String(Date.now()),
            price: 0,
            duration: 45,
            name: '',
            desc: '',
            image: 1,
            payment: 'onsite',
            active: false,
          })}
        </>
      )}
      {tab === 4 && (
        <>
          <p>
            Paris · 09:00-12:00,13:00-18:00 ·{' '}
            {t('Vide = fermé|Em branco = fechado|Blank = closed|Vacío = cerrado')}
          </p>
          {cfg.hours.map((h, i) => (
            <div className="row" key={i}>
              <span style={{ minWidth: 100 }}>
                {dayLabel('2026-01-' + String(4 + i).padStart(2, '0'), lang, { weekday: 'long' })}
              </span>
              <input style={{ maxWidth: 360 }} {...bind(cfg.hours, i)} />
            </div>
          ))}
          {field(cfg, 'gap', 'Pause (min)|Intervalo (min)|Buffer (min)|Pausa (min)', 'number')}
          <h3>{t('Indisponibilités|Bloqueios|Time off|Bloqueos')}</h3>
          {cfg.blocks.map((b, i) => (
            <div className="row" key={i}>
              {field(b, 'start', 'De|De|From|De', 'date')}
              {field(b, 'end', 'À|Até|To|Hasta', 'date')}
              {field(b, 'from', 'De|De|From|De', 'time')}
              {field(b, 'to', 'À|Até|To|Hasta', 'time')}
              <select {...bind(b, 'staff')}>
                <option value="">—</option>
                {cfg.staff.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              {del('blocks', i)}
            </div>
          ))}
          {add('blocks', { start: c.today, end: c.today, from: '00:00', to: '23:59', staff: '' })}
          <h3>{t('Équipe|Equipe|Team|Equipo')}</h3>
          {cfg.staff.map((s, i) => (
            <div className="row" key={i}>
              <label>
                <input {...bind(cfg.staff, i)} />
              </label>
              {del('staff', i)}
            </div>
          ))}
          {add('staff', '')}
        </>
      )}
      {tab === 5 && (
        <>
          {cfg.stock.map((s, i) => (
            <div key={i} className="row">
              {field(s, 'name', 'Produit|Produto|Product|Producto')}
              {field(s, 'qty', 'Stock|Estoque|Stock|Inventario', 'number')}
              {field(s, 'min', 'Min.', 'number')}
              {s.qty <= s.min && <strong className="danger">↓</strong>}
              {del('stock', i)}
            </div>
          ))}
          {add('stock', { name: '', qty: 1, min: 1 })}
        </>
      )}
      {tab === 6 && (
        <>
          <h3>{t('Dépenses|Despesas|Expenses|Gastos')}</h3>
          {cfg.expenses.map((s, i) => (
            <div key={i} className="row">
              {field(s, 'name', 'Description|Descrição|Description|Descripción')}
              {field(s, 'price', '€', 'number')}
              {field(s, 'date', 'Date|Data|Date|Fecha', 'date')}
              {del('expenses', i)}
            </div>
          ))}
          {add('expenses', { name: '', price: 0, date: when })}
          <h3>{t('Recettes|Receita|Income|Ingresos')}</h3>
          {done.map(record)}
        </>
      )}
      {tab === 7 && (
        <>
          <h3>{t('Couleurs|Cores|Colours|Colores')}</h3>
          {cfg.palette.map((p, i) => (
            <div className="row" key={i}>
              <label>
                <input {...bind(p, 0)} />
              </label>
              <label>
                <input {...bind(p, 1, 'color')} />
              </label>
              {del('palette', i)}
            </div>
          ))}
          {add('palette', ['', '#ffffff'])}
          {[
            [shapes, 'activeShapes'],
            [finishes, 'activeFinishes'],
          ].map(([options, k]) => (
            <div className="row record" key={k}>
              {options.map((val, i) => (
                <button
                  key={i}
                  className="chip"
                  aria-pressed={cfg[k].includes(i)}
                  onClick={() =>
                    edit((d) => (d[k] = d[k].includes(i) ? d[k].filter((j) => j !== i) : [...d[k], i]))
                  }
                >
                  {t(val)}
                </button>
              ))}
            </div>
          ))}
          {cfg.gallery.slice(0, 5).map((img, i) => (
            <div className="record row" key={i}>
              {i + 1}
              {upload(img, (path) => edit((d) => (d.gallery[i] = path)))}
            </div>
          ))}
        </>
      )}
      {tab === 8 && (
        <>
          {check(cfg, 'demo', 'Mode démo|Modo de demonstração|Demo mode|Modo de demostración')}
          <p>
            {t(
              'Désactiver uniquement après validation des prix et horaires.|Desative só após conferir os preços e horários.|Disable only after checking prices and hours.|Desactiva solo tras revisar tarifas y horarios.',
            )}
          </p>
          <div className="row">
            {Object.entries(data.integrations).map(([k, v]) => (
              <span className="chip" key={k}>
                {k} · {v ? 'ON' : 'OFF'}
              </span>
            ))}
          </div>
          {field(cfg, 'policy', 'Conditions|Condições|Policy|Condiciones')}
          {field(cfg, 'offers', 'Offres|Ofertas|Offers|Ofertas')}
          <h3>{t('Fidélité|Fidelidade|Loyalty|Fidelidad')}</h3>
          <div className="row">
            {field(cfg, 'threshold', 'Visites|Visitas|Visits|Visitas', 'number')}
            {field(cfg, 'reward', '%', 'number')}
          </div>
          <h3>{t('Codes promo|Cupons|Coupons|Cupones')}</h3>
          {cfg.coupons.map((b, i) => (
            <div key={i} className="row">
              {field(b, 'code', 'Code|Código|Code|Código')}
              {field(b, 'percent', '%', 'number')}
              {field(b, 'end', 'Fin|Fim|End|Fin', 'date')}
              {del('coupons', i)}
            </div>
          ))}
          {add('coupons', { code: '', percent: 10, end: '' })}
        </>
      )}
      <div className="row spread persist">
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
          {t('Quitter|Sair|Sign out|Salir')}
        </button>
        <button
          className="btn"
          disabled={!dirty}
          onClick={() =>
            run(async () => {
              await api('settings', { config: cfg })
              await load(true)
              await refresh()
              toast(t('Enregistré|Salvo|Saved|Guardado'))
            })
          }
        >
          <I n="Check" />
          {t('Enregistrer|Salvar|Save|Guardar')}
        </button>
      </div>
    </div>
  )
}
