import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { GlassButton, GlassCard, GlassTabs } from '@/components/liquid-glass'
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

/** True while the media query matches. */
function useMedia(query: string) {
  return useSyncExternalStore(
    (l) => {
      const m = matchMedia(query)
      m.addEventListener('change', l)
      return () => m.removeEventListener('change', l)
    },
    () => matchMedia(query).matches,
  )
}

function Nav() {
  const s = useSyncExternalStore(subscribe, () => nav)
  // An iPad (and a phone in landscape) has room for every word; under 360 pt (iPad Slide Over,
  // the smallest iPhones) the tabs take their small size so all six fit.
  const roomy = useMedia('(min-width: 600px)')
  const narrow = useMedia('(max-width: 359px)')
  if (!s) return null
  // The bar's own body is glass too, so the page bends under it at rest, not only while the
  // lens travels. Not `live`: that redraws every frame while on screen (battery on a phone); the
  // glass already reads the page again whenever it scrolls.
  return (
    <GlassCard className="rounded-full p-1.5">
    <GlassTabs
      aria-label="Sections"
      size={narrow ? 'sm' : 'md'}
      value={s.value}
      onValueChange={s.onChange}
      // Six sections do not fit a phone as words: each is its icon, the selected one adds its
      // word, and every one keeps its name for screen readers.
      options={s.tabs.map((t) => ({
        value: t.value,
        label: roomy || t.value === s.value ? t.label : undefined,
        'aria-label': t.label,
        // The planner's own line icons, drawn from its own markup.
        icon: <svg viewBox="0 0 24 24" aria-hidden dangerouslySetInnerHTML={{ __html: t.icon }} />,
      }))}
      className="!bg-transparent dark:!bg-transparent"
    />
    </GlassCard>
  )
}

/** Puts an existing planner element inside a glass card, keeping the element itself (its
 *  listeners and state come with it). */
function Adopt({ node }: { node: HTMLElement }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    ref.current?.appendChild(node)
  }, [node])
  return <div ref={ref} className="contents" />
}

const roots = new Map<HTMLElement, Root>()

/** Turns the planner's marked elements into glass: data-glass="card" or "button". */
function scan(scope: ParentNode) {
  // The planner redraws by replacing its HTML: let go of glass whose element has left the page.
  for (const [slot, root] of roots) {
    if (!slot.isConnected) {
      root.unmount()
      roots.delete(slot)
    }
  }
  scope.querySelectorAll<HTMLElement>('[data-glass]:not([data-glassed])').forEach((el) => {
    el.setAttribute('data-glassed', '')
    const slot = document.createElement('div')
    slot.style.display = 'contents'
    el.replaceWith(slot)
    const root = createRoot(slot)
    roots.set(slot, root)
    if (el.dataset.glass === 'button') {
      // The planner's click handler reads data-act / data-v, so the glass button carries them.
      root.render(
        <GlassButton size="md" className="w-10 !px-0 text-lg" aria-label={el.getAttribute('aria-label') ?? undefined} data-act={el.dataset.act} data-v={el.dataset.v}>
          {el.textContent}
        </GlassButton>,
      )
    } else {
      root.render(
        <GlassCard className="rounded-[24px]">
          <Adopt node={el} />
        </GlassCard>,
      )
    }
  })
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
  scan,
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
