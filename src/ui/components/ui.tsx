import { useEffect, type ReactNode } from 'react'
import { AlertTriangle, Info, X } from 'lucide-react'

export function Field(props: { label: string; hint?: string; error?: string | null; children: ReactNode }) {
  return (
    <label className="field">
      <span>{props.label}</span>
      {props.children}
      {props.error ? <small className="field-hint" style={{ color: 'var(--danger)' }}>{props.error}</small> : props.hint && <small className="field-hint">{props.hint}</small>}
    </label>
  )
}

export function Seg<T extends string | number>(props: {
  value: T | null
  options: { value: T; label: string; disabled?: boolean }[]
  onChange: (v: T) => void
  label?: string
}) {
  return (
    <div className="field">
      {props.label && <span>{props.label}</span>}
      <div className="seg" role="group">
        {props.options.map((o) => (
          <button type="button" key={String(o.value)} aria-pressed={props.value === o.value} disabled={o.disabled} onClick={() => props.onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Sheet(props: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!props.open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && props.onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [props.open, props.onClose])
  if (!props.open) return null
  return (
    <div className="sheet-backdrop" onClick={props.onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={props.title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" />
        <div className="sheet-head">
          <h2>{props.title}</h2>
          <button className="icon-btn" onClick={props.onClose} aria-label="إغلاق"><X size={18} /></button>
        </div>
        {props.children}
      </div>
    </div>
  )
}

export function Ring(props: { value: number; size?: number; stroke?: number; children?: ReactNode; track?: string; color?: string }) {
  const size = props.size ?? 96
  const stroke = props.stroke ?? 9
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const v = Math.max(0, Math.min(1, props.value))
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={props.track ?? 'var(--surface-2)'} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={props.color ?? 'var(--accent)'} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v)} />
      </svg>
      <div className="ring-label">{props.children}</div>
    </div>
  )
}

export function Avatar(props: { name: string; src: string | null; size?: 'lg' }) {
  return (
    <div className={'avatar' + (props.size === 'lg' ? ' lg' : '')}>
      {props.src ? <img src={props.src} alt="" /> : (props.name.trim()[0] ?? '؟')}
    </div>
  )
}

export function Note(props: { kind?: 'warn' | 'danger' | 'info'; children: ReactNode }) {
  const Icon = props.kind === 'info' || !props.kind ? Info : AlertTriangle
  return (
    <div className={'note' + (props.kind && props.kind !== 'info' ? ' ' + props.kind : '')}>
      <Icon size={16} />
      <div>{props.children}</div>
    </div>
  )
}

export function Num({ v, d = 1 }: { v: number; d?: number }) {
  return <span className="num">{Number.isInteger(v) ? v : v.toFixed(d)}</span>
}

// تصغير صورة إلى data URL (للصورة الشخصية — تُحفظ محليًا)
export function resizeImage(file: File, max = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * s)
      c.height = Math.round(img.height * s)
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', 0.85))
    }
    img.onerror = () => reject(new Error('تعذّر قراءة الصورة'))
    img.src = url
  })
}
