import React from 'react'
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  UserRound,
  Heart,
  Box,
  MoveRight,
  ArrowDown,
  ArrowUpRight,
  Menu,
  X,
  Check,
  Plus,
  Minus,
  RotateCcw,
  Download,
  MapPin,
  Clock3,
  MoveHorizontal,
  MessageCircle,
  Settings2,
  Trash2,
  Star,
  Phone,
  Maximize2,
  CalendarPlus,
  LockKeyhole,
  Globe,
  ArrowRight,
  SlidersHorizontal,
  Share2,
  ZoomIn,
  Image,
  LogOut,
} from 'lucide'
export const icons = {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  UserRound,
  Heart,
  Box,
  MoveRight,
  ArrowDown,
  ArrowUpRight,
  Menu,
  X,
  Check,
  Plus,
  Minus,
  RotateCcw,
  Download,
  MapPin,
  Clock3,
  MoveHorizontal,
  MessageCircle,
  Settings2,
  Trash2,
  Star,
  Phone,
  Maximize2,
  CalendarPlus,
  LockKeyhole,
  Globe,
  ArrowRight,
  SlidersHorizontal,
  Share2,
  ZoomIn,
  Image,
  LogOut,
}
export function I({ n, size = 19, ...props }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.55"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {icons[n].map(([tag, attr], i) => React.createElement(tag, { ...attr, key: i }))}
    </svg>
  )
}
export const api = async (action, data = {}) => {
  const res = await fetch('/api/' + action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  const r = await res.json()
  if (r.error) throw Error(r.error)
  return r
}
export const errors = {
  taken:
    'Créneau indisponible. Choisissez une autre heure.|Horário indisponível. Escolha outro.|Time unavailable. Pick another.|Elige otro horario.',
  auth: 'Accès refusé. Vérifiez vos identifiants.|Acesso negado. Confira seus dados.|Access denied. Check your credentials.|Acceso denegado. Revisa tus datos.',
  exists:
    'Compte existant. Connectez-vous.|Conta existente. Entre.|Account exists. Sign in.|Cuenta existente. Inicia sesión.',
  coupon: 'Code invalide|Cupom inválido|Invalid code|Código no válido',
  limit: 'Réessayez dans une minute.|Tente em um minuto.|Try again in a minute.|Intenta en un minuto.',
  stale: 'Actualisez le panneau.|Atualize o painel.|Refresh dashboard.|Actualiza el panel.',
  staff: 'Rendez-vous en cours|Há reservas ativas para a profissional|Active appointments|Hay citas activas',
  service:
    'Vérifiez les soins et les prix.|Confira os serviços e preços.|Check services and prices.|Revisa servicios y precios.',
  invalid:
    'Vérifiez les informations et réessayez.|Confira os dados e tente novamente.|Check your details and retry.|Revisa los datos e inténtalo de nuevo.',
}
export function Brand() {
  return (
    <a className="brand" href="#top">
      <span className="mono">
        J<i>S</i>
      </span>
      <span className="wordmark">
        <small>MAISON</small>JAKE SOUZA
      </span>
    </a>
  )
}
export function Palette({ options, onPick, value }) {
  return (
    <div className="palette">
      {options.map(([name, color]) => (
        <button
          type="button"
          className="swatch"
          key={color}
          style={{ '--tone': color }}
          onClick={() => onPick(color)}
          title={name}
          aria-label={name}
          aria-pressed={value === color}
        />
      ))}
    </div>
  )
}
export const saveFile = (url, name) => {
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
}
export function Modal({ close, children, wide, label }) {
  const ref = React.useRef()
  React.useEffect(() => {
    const d = ref.current
    d.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      d.close()
      document.body.style.overflow = ''
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={close}
      className={wide ? 'wide' : ''}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="inside">
        <button className="round close" aria-label="×" onClick={close}>
          <I n="X" />
        </button>
        {children}
      </div>
    </dialog>
  )
}
export const Demo = ({ t }) => (
  <p className="notice">
    {t(
      'Mode démo · Tarifs et créneaux indicatifs. Aucune réservation réelle. Pour réserver, contactez Jake sur WhatsApp.|Demonstração · Preços e horários ilustrativos. Para agendar de verdade, fale com a Jake pelo WhatsApp.|Preview · Sample prices and times. Contact Jake on WhatsApp for a real appointment.|Demostración · Precios y horarios de ejemplo. Reserva real por WhatsApp.',
    )}
  </p>
)
