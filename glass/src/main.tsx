import { useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'

import { GlassTabs } from '@/components/liquid-glass'
import {
  createConfirm,
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from '@/components/liquid-glass/glass-dialog'
import { GlassToaster, toast } from '@/components/liquid-glass/glass-toast'

import './glass.css'

// The bridge the plain page talks to: window.PlannerGlass.
type Tab = { value: string; label: string; icon: string }
type NavState = { tabs: Tab[]; value: string; onChange: (v: string) => void } | null

let nav: NavState = null
const listeners = new Set<() => void>()
const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l))

function Nav() {
  const s = useSyncExternalStore(subscribe, () => nav)
  if (!s) return null
  return (
    <GlassTabs
      aria-label="Sections"
      size="md"
      value={s.value}
      onValueChange={s.onChange}
      // Six sections do not fit a phone as words: each is its icon, the selected one adds its
      // word, and every one keeps its name for screen readers.
      options={s.tabs.map((t) => ({
        value: t.value,
        label: t.value === s.value ? t.label : undefined,
        'aria-label': t.label,
        // The planner's own line icons, drawn from its own markup.
        icon: <svg viewBox="0 0 24 24" aria-hidden dangerouslySetInnerHTML={{ __html: t.icon }} />,
      }))}
    />
  )
}

type Ask = { title: string; description?: string; confirm: string }
let asking: Ask = { title: '', confirm: '' }
const askListeners = new Set<() => void>()

function Overlays() {
  const [ask] = useState(() => createConfirm())
  confirmImpl = async (a) => {
    asking = a
    askListeners.forEach((l) => l())
    return ask()
  }
  const q = useSyncExternalStore((l) => (askListeners.add(l), () => askListeners.delete(l)), () => asking)
  return (
    <>
      <GlassToaster />
      <GlassDialog alert controller={ask.controller}>
        <GlassDialogContent>
          <GlassDialogTitle>{q.title}</GlassDialogTitle>
          {q.description && <GlassDialogDescription>{q.description}</GlassDialogDescription>}
          <GlassDialogFooter>
            <GlassDialogClose>Cancel</GlassDialogClose>
            <GlassDialogClose variant="solid" value="confirm">{q.confirm}</GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>
    </>
  )
}

let confirmImpl: (a: Ask) => Promise<boolean> = async (a) => window.confirm(a.title)

let navRoot: ReturnType<typeof createRoot> | null = null

const api = {
  /** Draws the bottom tab bar as glass tabs inside `el`. Call again to update. */
  nav(el: HTMLElement, tabs: Tab[], value: string, onChange: (v: string) => void) {
    if (!navRoot) {
      el.textContent = ''
      el.classList.add('glass')
      navRoot = createRoot(el)
      navRoot.render(<Nav />)
    }
    nav = { tabs, value, onChange }
    listeners.forEach((l) => l())
  },
  /** Shows a toast: kind is 'success', 'error' or 'info'. */
  toast(text: string, kind: 'success' | 'error' | 'info' = 'info') {
    if (kind === 'success') toast.success(text)
    else if (kind === 'error') toast.error(text)
    else toast(text)
  },
  /** Asks a question in a glass alert. Resolves true only for the confirming answer. */
  confirm(a: Ask) {
    return confirmImpl(a)
  },
}

declare global {
  interface Window {
    PlannerGlass?: typeof api
  }
}

const host = document.createElement('div')
host.id = 'glass-overlays'
document.body.appendChild(host)
createRoot(host).render(<Overlays />)

window.PlannerGlass = api
window.dispatchEvent(new Event('glass:ready'))
