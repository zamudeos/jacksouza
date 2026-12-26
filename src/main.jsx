import React, { useEffect, useState, useRef, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import {
  langs,
  translate,
  base,
  shapes,
  sizes,
  finishes,
  skins,
  rings,
  fingers,
  creations,
  photo,
  describe,
  bookLabel,
  price,
  address,
  wa,
  maps,
} from './data'
import { api, I, errors, Brand, Modal, Palette, Demo, saveFile } from './ui'
import { Booking, Account, Appointment } from './booking'
import '@fontsource/cormorant-garamond/latin-400.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-500-italic.css'
import '@fontsource/dm-sans/latin-400.css'
import '@fontsource/dm-sans/latin-500.css'
import '@fontsource/dm-sans/latin-600.css'
import './style.css'
const Admin = lazy(() => import('./admin'))
const Hand = lazy(() => import('./hand'))
const nav = [
  ['studio', 'Essayage 3D|Provador 3D|3D try-on|Probador 3D'],
  ['soins', 'Prestations|Serviços|Services|Servicios'],
  ['galerie', 'Galerie|Galeria|Gallery|Galería'],
  ['maison', 'La Maison|A Maison|The Maison|La Maison'],
  ['contact', 'Contact|Contato|Contact|Contacto'],
]
const nailPaths = [
  'M637 579 Q638 543 677 487 Q706 445 725 440 C750 431 777 461 763 492 Q751 525 703 570 Q642 614 637 579',
  'M722 749 Q725 714 759 659 Q791 608 813 603 C837 599 865 627 855 656 Q842 697 794 741 Q722 796 722 749',
  'M873 810 Q876 773 925 713 Q957 675 978 668 C1002 664 1024 693 1015 717 Q999 758 947 797 Q877 846 873 810',
  'M1130 774 Q1130 750 1177 691 Q1213 648 1231 655 C1253 656 1265 684 1251 700 Q1215 757 1169 778 Q1134 795 1130 774',
]
function Hero({ t, c, look, update, book }) {
  const wrap = useRef(),
    shade = c.palette.find((p) => p[1] === look.c[1]) || c.palette[0]
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    function move() {
      if (!motion.matches && wrap.current)
        wrap.current.style.setProperty('--shift', Math.min(1, scrollY / innerHeight))
    }
    move()
    window.addEventListener('scroll', move, { passive: true })
    return () => window.removeEventListener('scroll', move)
  }, [])
  return (
    <section className="hero" ref={wrap}>
      <div className="scene">
        <svg viewBox="0 0 1672 941" preserveAspectRatio="none" aria-hidden="true">
          <image href="/images/editorial.png" width="1672" height="941" />
          {shade[1] !== base.c[0] && (
            <>
              <defs>
                <filter id="paint" colorInterpolationFilters="sRGB">
                  <feColorMatrix type="saturate" values="0" />
                  <feComponentTransfer>
                    <feFuncR type="linear" slope="1.7" intercept="-.26" />
                    <feFuncG type="linear" slope="1.7" intercept="-.26" />
                    <feFuncB type="linear" slope="1.7" intercept="-.26" />
                  </feComponentTransfer>
                </filter>
                <clipPath id="nails">
                  {nailPaths.map((d) => (
                    <path key={d} d={d} />
                  ))}
                </clipPath>
              </defs>
              <g clipPath="url(#nails)">
                <image href="/images/editorial.png" width="1672" height="941" filter="url(#paint)" />
                <rect width="100%" height="100%" fill={shade[1]} style={{ mixBlendMode: 'multiply' }} />
                <path
                  d="M661 548 Q701 482 726 466 Q707 485 661 548 M750 717 Q795 638 821 622 Q785 666 750 717 M901 779 Q957 697 982 687 Q967 703 901 779 M1145 754 Q1194 685 1224 669 Q1200 691 1145 754"
                  fill="white"
                  opacity=".8"
                />
              </g>
            </>
          )}
        </svg>
      </div>
      <div className="heroCopy">
        <div className="eyebrow">
          <span /> Nail Studio <b>·</b> Vaujours, France
        </div>
        <h1>
          L’Art de
          <br />
          <em>l’Ongle</em>
          <svg className="spark" viewBox="0 0 48 53">
            <path d="M20 3C22 23 23 25 39 27C23 29 22 32 20 52C18 32 17 29 1 27C17 25 18 23 20 3M39 0Q39 9 47 10Q39 11 39 20Q38 11 31 10Q38 9 39 0" />
          </svg>
        </h1>
        <p>
          {t('La précision brésilienne,|A precisão brasileira,|Brazilian precision,|La precisión brasileña,')}
          <br />
          {t('l’élégance parisienne.|a elegância parisiense.|Parisian elegance.|la elegancia parisina.')}
        </p>
        <div className="actions">
          <a className="btn" href="#studio">
            <I n="Box" size={21} />
            {t('Essayer en 3D|Experimentar em 3D|Try in 3D|Probar en 3D')}
          </a>
          <button className="link" onClick={() => book()}>
            {t('Prendre rendez-vous|Agendar horário|Book an appointment|Pedir cita')}{' '}
            <I n="MoveRight" size={22} />
          </button>
        </div>
      </div>
      <div className="heroFoot">
        <a href="#studio" className="discover">
          <span className="round">
            <I n="ArrowDown" size={16} />
          </span>
          {t('Défiler|Role para explorar|Scroll|Desliza')}
        </a>
        <div className="tones">
          <span>{shade[0]}</span>
          <Palette
            options={c.palette.slice(0, 5)}
            onPick={(color) => update({ c: Array(5).fill(color) })}
            value={shade[1]}
          />
          <a href="#studio" aria-label="3D">
            <I n="ArrowUpRight" size={19} />
          </a>
        </div>
      </div>
    </section>
  )
}
function Studio({ t, look, update, c, book, save, share }) {
  const [finger, F] = useState(-1),
    [tab, T] = useState(0),
    [zoom, Z] = useState(1),
    [reset, R] = useState(0)
  const canvas = useRef(),
    section = useRef(),
    [show, S] = useState(false)
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) S(true)
      },
      { rootMargin: '350px' },
    )
    obs.observe(section.current)
    return () => obs.disconnect()
  }, [])
  function opts(key, label, values, enabled) {
    return (
      <div className="setting">
        <strong>{t(label)}</strong>
        <div className="row">
          {values.map(
            (v, i) =>
              (!enabled || enabled.includes(i)) && (
                <button
                  key={i}
                  className="chip"
                  aria-pressed={look[key] === i}
                  onClick={() => update({ [key]: i })}
                >
                  {t(v)}
                </button>
              ),
          )}
        </div>
      </div>
    )
  }
  const col = look.c[Math.max(finger, 0)]
  return (
    <section ref={section} id="studio" className="studio">
      <div className="viewer">
        <div className="tools">
          <button className="round" title="+" onClick={() => Z(Math.min(1.7, zoom + 0.15))}>
            <I n="Plus" />
          </button>
          <button className="round" title="−" onClick={() => Z(Math.max(0.7, zoom - 0.15))}>
            <I n="Minus" />
          </button>
          <button
            className="round"
            title="Reset"
            onClick={() => {
              R(reset + 1)
              Z(1)
            }}
          >
            <I n="RotateCcw" />
          </button>
        </div>
        {show && (
          <Suspense fallback={<div className="loading">JS</div>}>
            <Hand {...{ look, zoom, reset, canvas, t }} />
          </Suspense>
        )}
        <div className="dragHint">
          <I n="MoveHorizontal" />
          {t('Glisser pour tourner|Arraste para girar|Drag to rotate|Arrastra para girar')}
        </div>
      </div>
      <div className="settings">
        <div className="eyebrow">
          <span />
          {t('Essayage virtuel|Provador virtual|Virtual try-on|Probador virtual')} · 3D
        </div>
        <h2>
          {t('Votre|Seu|Your|Tu')} <em>{t('signature|estilo|signature|estilo')}</em>
        </h2>
        <div className="tabs">
          {[
            'Couleur|Cor|Colour|Color',
            'Forme|Formato|Shape|Forma',
            'Finition|Acabamento|Finish|Acabado',
            'Main|Mão|Hand|Mano',
          ].map((v, i) => (
            <button key={i} onClick={() => T(i)} aria-pressed={tab === i}>
              {t(v)}
            </button>
          ))}
        </div>
        <div className="panel">
          {tab === 0 ? (
            <>
              <div className="row spread">
                <strong>{c.palette.find((a) => a[1] === col)?.[0] || col}</strong>
                <select value={finger} onChange={(e) => F(+e.target.value)}>
                  <option value="-1">{t('Tous les ongles|Todas as unhas|All nails|Todas las uñas')}</option>
                  {fingers.map((f, i) => (
                    <option value={i} key={i}>
                      {t(f)}
                    </option>
                  ))}
                </select>
              </div>
              <Palette
                options={c.palette}
                value={col}
                onPick={(color) =>
                  update({ c: look.c.map((v, i) => (finger === -1 || finger === i ? color : v)) })
                }
              />
            </>
          ) : tab === 1 ? (
            <>
              {opts('shape', 'Forme|Formato|Shape|Forma', shapes, c.activeShapes)}
              {opts('size', 'Longueur|Comprimento|Length|Largo', sizes)}
            </>
          ) : tab === 2 ? (
            opts('finish', 'Effet|Efeito|Effect|Efecto', finishes, c.activeFinishes)
          ) : (
            <>
              <strong>{t('Teint|Tom de pele|Skin tone|Tono de piel')}</strong>
              <Palette
                options={skins.map((tone, i) => [String(i + 1), tone])}
                value={skins[look.skin]}
                onPick={(v) => update({ skin: skins.indexOf(v) })}
              />
              {opts('ring', 'Bijoux|Joias|Jewellery|Joyas', rings)}
            </>
          )}
        </div>
        <div className="row">
          <button className="btn" onClick={() => book(undefined, look)}>
            {t('Je veux ce look|Quero esse visual|Book this look|Quiero este look')} <I n="ArrowRight" />
          </button>
          {[
            [save, 'Heart', 'Favoris|Favoritos|Favourites|Favoritos'],
            [
              () => canvas.current && saveFile(canvas.current.toDataURL(), 'Maison-Jake-Souza.png'),
              'Download',
              'Image|Imagem|Image|Imagen',
            ],
          ].map(([fn, n, title]) => (
            <button key={n} className="round" title={t(title)} onClick={fn}>
              <I n={n} />
            </button>
          ))}
        </div>
        <a href={share} className="textlink" target="_blank">
          <I n="MessageCircle" size={16} />{' '}
          {t('Partager avec Jake|Enviar para Jake|Share with Jake|Enviar a Jake')} · WhatsApp
        </a>
      </div>
    </section>
  )
}
function App() {
  const [lang, L] = useState(
    () => localStorage.lang || langs.find((l) => navigator.language.startsWith(l)) || 'fr',
  )
  const [state, A] = useState(),
    [modal, M] = useState(''),
    [menu, N] = useState(''),
    [msg, B] = useState(''),
    [look, P] = useState(base),
    [arg, D] = useState({}),
    [fav, V] = useState(() => JSON.parse(localStorage.fav || '[]'))
  const timeout = useRef(),
    t = translate(lang),
    c = state?.config,
    profile = state?.profile
  function toast(s) {
    B(s)
    clearTimeout(timeout.current)
    timeout.current = setTimeout(() => B(''), 4500)
  }
  const error = (e) => toast(t(errors[e.message] || errors.invalid))
  async function run(fn) {
    try {
      await fn()
    } catch (e) {
      error(e)
    }
  }
  const refresh = async () => {
    const r = await api('state')
    A(r)
    return r
  }
  function open(k, data = {}) {
    D(data)
    M(k)
    N('')
  }
  function close() {
    M('')
    if (/^#(rdv|admin)/.test(location.hash)) history.replaceState(null, '', location.pathname)
  }
  function route() {
    const [, key, secret] = location.hash.split('/')
    if (location.hash === '#admin') open('admin')
    else if (location.hash.startsWith('#rdv/'))
      run(async () => {
        const p = { id: key, secret }
        await api('payment', p)
        open('ticket', { ...(await api('details', p)), secret })
      })
  }
  useEffect(() => {
    run(async () => {
      const r = await refresh()
      P({
        ...base,
        c: Array(5).fill(r.config.palette[0][1]),
        shape: r.config.activeShapes[0],
        finish: r.config.activeFinishes[0],
      })
      route()
      if (nav.some(([k]) => location.hash === '#' + k))
        setTimeout(() => document.getElementById(location.hash.slice(1))?.scrollIntoView(), 100)
    })
    window.addEventListener('hashchange', route)
    return () => window.removeEventListener('hashchange', route)
  }, [])
  useEffect(() => {
    document.documentElement.lang = lang
    localStorage.lang = lang
  }, [lang])
  if (!c) return <div className="loading">{msg || 'JS'}</div>
  const book = (service, style, moving) =>
    open('booking', {
      service,
      look: style ?? (JSON.stringify(look) !== JSON.stringify(base) ? look : undefined),
      moving,
    })
  const update = (patch) => P((l) => ({ ...l, ...patch }))
  function tryLook(style) {
    P({
      ...style,
      shape: c.activeShapes.includes(style.shape) ? style.shape : c.activeShapes[0],
      finish: c.activeFinishes.includes(style.finish) ? style.finish : c.activeFinishes[0],
    })
    close()
    setTimeout(() => document.getElementById('studio').scrollIntoView(), 10)
  }
  const modifyFav = (style, remove = false) =>
    run(async () => {
      if (profile) {
        await api('favorite', { look: style, remove })
        await refresh()
      } else {
        const list = fav.filter((f) => JSON.stringify(f) !== JSON.stringify(style))
        if (!remove) list.unshift(style)
        V(list)
        localStorage.fav = JSON.stringify(list)
      }
      if (!remove)
        toast(
          t(
            profile
              ? 'Ajouté aux favoris|Adicionado aos favoritos|Added to favourites|Guardado en favoritos'
              : 'Favori enregistré sur cet appareil|Favorito salvo neste aparelho|Saved on this device|Guardado en este dispositivo',
          ),
        )
    })
  const share = wa(
    t(
      'Bonjour Jake, je souhaite réserver ce look.|Olá, Jake! Quero agendar este visual.|Hello Jake, I’d like to book this look.|Hola Jake, quiero reservar este look.',
    ) +
      ' ' +
      describe(look, c.palette, t),
  )
  const props = {
    ...state,
    t,
    c,
    lang,
    run,
    toast,
    error,
    refresh,
    close,
    book,
    open,
    tryLook,
    fav,
    modifyFav,
    arg,
  }
  const entry = creations[arg.i] || creations[0]
  return (
    <div id="top" onClick={() => menu && N('')}>
      <header>
        <Brand />
        <nav className={menu === 'nav' ? 'shown' : ''}>
          {nav.map(([key, label]) => (
            <a href={'#' + key} key={key}>
              {t(label)}
            </a>
          ))}
          <button className="mobile" onClick={() => open('account')}>
            Mon Espace Maison
          </button>
        </nav>
        <div className="right">
          <div className="lang">
            <button
              onClick={(e) => {
                e.stopPropagation()
                N(menu === 'lang' ? '' : 'lang')
              }}
            >
              {lang.toUpperCase()}
              <I n="ChevronDown" size={14} />
            </button>
            {menu === 'lang' && (
              <div>
                {langs.map((l, i) => (
                  <button key={l} onClick={() => L(l)}>
                    {['Français', 'Português', 'English', 'Español'][i]}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button aria-label="Mon Espace Maison" className="account" onClick={() => open('account')}>
            <I n="UserRound" size={21} />
          </button>
          <button className="btn" onClick={() => book()}>
            <I n="CalendarDays" size={17} />
            {t(bookLabel)}
          </button>
          <button
            className="mobile"
            aria-label="Menu"
            onClick={(e) => {
              e.stopPropagation()
              N(menu === 'nav' ? '' : 'nav')
            }}
          >
            <I n={menu === 'nav' ? 'X' : 'Menu'} size={23} />
          </button>
        </div>
      </header>
      <main>
        <Hero {...{ c, t, look, update, book }} />
        <Studio {...{ c, t, look, update, book, share }} save={() => modifyFav(look)} />
        <section id="soins" className="block">
          <div>
            <div className="eyebrow">
              <span />
              {t('Carte des soins|Catálogo|Treatment menu|Catálogo')}
            </div>
            <h2>
              {t('Nos|Nossos|Our|Nuestros')} <em>{t('prestations|serviços|services|servicios')}</em>
            </h2>
          </div>
          {c.demo && <Demo t={t} />}
          <div className="services">
            {c.services
              .filter((a) => !a.extra)
              .map((s) => (
                <button key={s.id} onClick={() => book(s.id, look)}>
                  <img loading="lazy" src={photo(s.image)} />
                  <div>
                    <h3>{t(s.name)}</h3>
                    <span>{t(s.desc)}</span>
                  </div>
                  <span>{s.duration} min</span>
                  <strong>{price(s.price)}</strong>
                  <I n="ArrowUpRight" />
                </button>
              ))}
          </div>
        </section>
        <section id="galerie" className="block">
          <div className="eyebrow">
            <span />
            {t('Galerie|Galeria|Gallery|Galería')}
          </div>
          <h2>
            {t('Les créations de|Criações de|Creations by|Creaciones de')} <em>Jake</em>
          </h2>
          <div className="grid">
            {creations.slice(0, 5).map(([name], i) => (
              <button key={i} onClick={() => open('photo', { i })}>
                <div>
                  <img loading="lazy" src={photo(c.gallery[i])} alt={name} />
                </div>
                {name}
                <I n="ArrowUpRight" />
              </button>
            ))}
          </div>
        </section>
        <section id="maison" className="about">
          <img loading="lazy" src="/images/jack_profile1.jpeg" alt="Jake Souza" />
          <div>
            <div className="eyebrow">
              <span />
              La Maison
            </div>
            <h2>
              Jake <em>Souza</em>
            </h2>
            <p>
              {t(
                'À Vaujours, Jake allie la précision de la manucure brésilienne aux nuances délicates du nude parisien. Une courbe, un reflet, une pointe de couleur. Chaque détail se décide avec vous.|Em Vaujours, Jake combina a precisão da manicure brasileira com os tons delicados do nude parisiense. A curvatura, o brilho e o toque de cor são escolhidos com você.|In Vaujours, Jake pairs the precision of Brazilian nail care with the subtle shades of Parisian nude. From the curve to the shine, every detail is chosen with you.|En Vaujours, Jake combina la precisión de la manicura brasileña con los tonos delicados del nude parisino. Elige contigo cada detalle, desde la curva hasta el brillo.',
              )}
            </p>
            <button className="btn" onClick={() => book()}>
              {t(bookLabel)}
              <I n="ArrowRight" />
            </button>
          </div>
        </section>
        {c.reviews.length > 0 && (
          <section className="block">
            {c.reviews.map((v, i) => (
              <blockquote key={i}>
                “{v.text}” · {v.author} {'★'.repeat(v.rating)}
              </blockquote>
            ))}
          </section>
        )}
      </main>
      <footer id="contact">
        <Brand />
        <a href={maps} target="_blank">
          <I n="MapPin" />
          {address}
        </a>
        <a href={wa('Bonjour Jake !')} target="_blank">
          <I n="MessageCircle" />
          WhatsApp · 06 11 93 00 53
        </a>
        <button onClick={() => open('account')}>Mon Espace Maison</button>
        <button onClick={() => open('admin')}>
          <I n="LockKeyhole" size={15} /> Jake
        </button>
      </footer>
      {modal && (
        <Modal key={modal} label={modal} close={close} wide={modal === 'admin' && state.admin}>
          <Suspense fallback="…">
            {modal === 'booking' ? (
              <Booking {...props} />
            ) : modal === 'ticket' ? (
              <Appointment {...props} b={arg} />
            ) : modal === 'admin' && state.admin ? (
              <Admin {...props} />
            ) : modal === 'photo' ? (
              <div className="preview">
                <h2>{entry[0]}</h2>
                <img src={photo(c.gallery[arg.i])} alt={entry[0]} />
                <div className="row">
                  <button
                    className="btn"
                    onClick={() =>
                      tryLook({
                        ...base,
                        shape: entry[4],
                        finish: entry[3],
                        c: Array(5).fill(c.palette[entry[2]]?.[1] || c.palette[0][1]),
                      })
                    }
                  >
                    <I n="Box" />
                    {t(nav[0][1])}
                  </button>
                  <button
                    className="link"
                    onClick={() =>
                      book(undefined, {
                        ...base,
                        shape: entry[4],
                        finish: entry[3],
                        c: Array(5).fill(c.palette[entry[2]]?.[1] || c.palette[0][1]),
                      })
                    }
                  >
                    {t(bookLabel)} <I n="ArrowRight" />
                  </button>
                </div>
              </div>
            ) : (
              <Account {...props} adminMode={modal === 'admin'} />
            )}
          </Suspense>
          {msg && <div className="toast">{msg}</div>}
        </Modal>
      )}
      {!modal && msg && <div className="toast">{msg}</div>}
    </div>
  )
}
createRoot(document.getElementById('root')).render(<App />)
