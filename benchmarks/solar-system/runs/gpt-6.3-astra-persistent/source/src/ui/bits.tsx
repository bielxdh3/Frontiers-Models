import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Copy as CopyIcon,
  ExternalLink,
  X,
  type LucideIcon,
} from 'lucide-react'
import {
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { app as a } from '../controller'
import { pathFor } from '../scene/assets'
import { catalog, ids, mapped, type Id } from '../science/catalog'
export function useApp() {
  useSyncExternalStore(a.subscribed, a.current)
  return a
}
export function useLive() {
  useSyncExternalStore(a.pulse, a.stamp)
  return a.clock
}
type IconProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: LucideIcon
  label: string
  size?: number
  active?: boolean
  hint?: string
}
export function Icon({ icon: IconSvg, label, size = 20, active, className = '', hint, ...props }: IconProps) {
  return (
    <button
      type="button"
      className={'icon ' + className + (active ? ' on' : '')}
      title={hint || label}
      aria-label={label}
      aria-pressed={active}
      {...props}
    >
      <IconSvg size={size} aria-hidden />
    </button>
  )
}
type BProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: LucideIcon
  primary?: boolean
  active?: boolean
}
export function Button({ icon: I, primary, active, className = '', children, ...props }: BProps) {
  return (
    <button
      type="button"
      className={'btn ' + (primary ? 'primary ' : '') + (active ? 'on ' : '') + className}
      aria-pressed={active}
      {...props}
    >
      {I && <I aria-hidden size={17} />}
      {children}
    </button>
  )
}
export function Link({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      className="link"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={a.l.tr('Abre em outra aba', 'Opens in a new tab')}
    >
      {children}
      <ExternalLink size={14} aria-hidden />
    </a>
  )
}
export function Thumb({ id, size = 32 }: { id: Id; size?: number }) {
  const [failed, setFailed] = useState(false)
  const style = {
    '--planet': catalog[id].color,
    '--photo': mapped.includes(id) && !failed ? 'url("' + pathFor(id) + '")' : 'none',
    '--diameter': size + 'px',
  } as CSSProperties
  return (
    <span className={'thumb t-' + id} aria-hidden style={style}>
      <span />
      {mapped.includes(id) && !failed && (
        <img src={pathFor(id)} alt="" onError={() => setFailed(true)} hidden />
      )}
    </span>
  )
}
export function Row({
  icon: I,
  children,
  onClick,
  detail,
  active,
  arrow = true,
  disabled = false,
}: {
  icon?: LucideIcon
  children: ReactNode
  onClick: () => void
  detail?: ReactNode
  active?: boolean
  arrow?: boolean
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      className={'menu-row' + (active ? ' active' : '')}
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
    >
      {I && <I size={19} aria-hidden />}
      <span>
        {children}
        {detail && <small>{detail}</small>}
      </span>
      {arrow && (active ? <Check aria-hidden size={16} /> : <ChevronRight aria-hidden size={15} />)}
    </button>
  )
}
export function Switch({
  label,
  checked,
  onChange,
  disabled = false,
  help,
}: {
  label: ReactNode
  checked: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
  help?: string
}) {
  return (
    <label className={'switch' + (disabled ? ' disabled' : '')}>
      <span>
        {label}
        {help && <small>{help}</small>}
      </span>
      <input
        type="checkbox"
        role="switch"
        disabled={disabled}
        checked={checked}
        onChange={e => onChange(e.target.checked)}
      />
      <span aria-hidden className="track">
        <Check size={11} />
      </span>
    </label>
  )
}
export function Range({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  unit = '',
  display,
  disabled,
  onFinish,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
  unit?: string
  display?: string
  disabled?: boolean
  onFinish?: () => void
}) {
  const str = display ?? a.l.n(value, 3) + unit
  return (
    <label className="range">
      <span>
        {label}
        <span className="range-value" aria-hidden="true">
          {str}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        value={value}
        aria-label={label}
        aria-valuetext={str}
        style={{ '--pct': (100 * (value - min)) / (max - min) + '%' } as CSSProperties}
        onChange={e => onChange(+e.target.value)}
        onPointerUp={onFinish}
        onBlur={onFinish}
        onKeyUp={onFinish}
      />
    </label>
  )
}
type Option<T extends string> = [T, string]
type SelectProps<T extends string> = {
  label: string
  value: T
  items: Option<T>[]
  onChange: (x: T) => void
  hiddenLabel?: boolean
  disabled?: boolean
}
export function Select<T extends string>({
  label,
  value,
  items,
  onChange,
  hiddenLabel = false,
  disabled,
}: SelectProps<T>) {
  return (
    <label className={'select' + (hiddenLabel ? ' hiddenLabel' : '')}>
      <span className={hiddenLabel ? 'sr' : ''}>{label}</span>
      <span className="input-wrap">
        <select
          disabled={disabled}
          aria-label={label}
          value={value}
          onChange={e => onChange(e.target.value as T)}
        >
          {items.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <ChevronDown size={15} aria-hidden />
      </span>
    </label>
  )
}
export function BodySelect({
  label,
  value,
  onChange,
  options = ids,
  hiddenLabel,
}: {
  label: string
  value: Id
  onChange: (id: Id) => void
  options?: Id[]
  hiddenLabel?: boolean
}) {
  return (
    <Select
      label={label}
      value={value}
      items={options.map(id => [id, a.l.name(id)])}
      onChange={onChange}
      hiddenLabel={hiddenLabel}
    />
  )
}
export function Segments<T extends string>({
  label,
  value,
  items,
  onChange,
}: {
  label: string
  value: T
  items: Option<T>[]
  onChange: (x: T) => void
}) {
  return (
    <div className="segments" role="group" aria-label={label}>
      {items.map(([v, l]) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>
          {l}
        </button>
      ))}
    </div>
  )
}
export function Metrics({ items }: { items: [ReactNode, ReactNode][] }) {
  return (
    <dl className="metrics">
      {items.map(([k, v], i) => (
        <div key={i}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}
export function Term({ id, children }: { id: string; children: ReactNode }) {
  return (
    <button type="button" className="term" onClick={() => a.term(id)}>
      {children} <CircleHelp aria-hidden size={13} />
    </button>
  )
}
export function Note({ children, tone = '' }: { children: ReactNode; tone?: string }) {
  return <div className={'note ' + tone}>{children}</div>
}
export function Heading({
  children,
  close,
  back,
  small = false,
}: {
  children: ReactNode
  close?: () => void
  back?: () => void
  small?: boolean
}) {
  const { tr } = a.l
  return (
    <div className={'heading' + (small ? ' compact' : '')}>
      {back && <Icon icon={ArrowLeft} label={tr('Voltar', 'Back')} onClick={back} />}
      <h2>{children}</h2>
      {close && <Icon label={tr('Fechar', 'Close')} icon={X} size={19} onClick={close} />}
    </div>
  )
}
export function Dialog({
  title,
  children,
  close,
  back,
  kind = '',
  footer,
}: {
  title: string
  children: ReactNode
  close?: () => void
  back?: () => void
  kind?: string
  footer?: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const onClose = close || (() => a.closeTool())
  useLayoutEffect(() => {
    const d = ref.current!
    d.showModal()
    ;(
      d.querySelector<HTMLElement>('[data-initial]') ||
      d.querySelector<HTMLElement>('.heading button') ||
      d
    ).focus({ preventScroll: true })
    return () => {
      d.close()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={'panel modal ' + kind}
      onCancel={e => {
        e.preventDefault()
        onClose()
      }}
      onClick={e => {
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect()
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
            onClose()
        }
      }}
    >
      <Heading
        close={onClose}
        back={back || (!close && a.toolsBack.length ? () => a.closeTool() : undefined)}
      >
        {title}
      </Heading>
      <div className="modal-body">{children}</div>
      {footer && <div className="modal-foot">{footer}</div>}
      {a.notice && (
        <div className="inline-toast" role="status">
          {a.notice}
        </div>
      )}
    </dialog>
  )
}
export function Copy({ text, label }: { text: string; label?: string }) {
  const [failed, setFailed] = useState(false)
  const { tr } = a.l
  return (
    <>
      <Button
        icon={CopyIcon}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text)
            a.toast(tr('Copiado.', 'Copied.'))
            setFailed(false)
          } catch {
            a.error('clip')
            setFailed(true)
          }
        }}
      >
        {label || tr('Copiar', 'Copy')}
      </Button>
      {failed && (
        <textarea
          readOnly
          aria-label={tr('Texto para copiar', 'Text to copy')}
          value={text}
          onFocus={e => e.target.select()}
        />
      )}
    </>
  )
}
export function Info({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details>
      <summary>{title}</summary>
      <div className="detail">{children}</div>
    </details>
  )
}
export function ToolFooter({ reset, label }: { reset?: () => void; label?: string }) {
  const { tr } = a.l
  return (
    <>
      {reset && <Button onClick={reset}>{tr('Reiniciar laboratório', 'Reset laboratory')}</Button>}
      <Button primary icon={ArrowLeft} onClick={() => a.closeTool()}>
        {label || tr('Voltar à vista anterior', 'Return to previous view')}
      </Button>
    </>
  )
}
