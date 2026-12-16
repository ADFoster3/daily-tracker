import { useLayoutEffect, useRef, type ReactNode } from 'react'

type Props = {
  title: string
  onClose: () => void
  // Shows a Back button, for sheets with more than one step.
  onBack?: () => void
  // Keeps the sheet at full height, so it doesn't jump about as its contents change.
  tall?: boolean
  children: ReactNode
}

// A panel that slides up over the home screen. <dialog> is the browser's own pop-up: it keeps
// the keyboard and screen readers inside it, and closes with Escape.
export function Sheet({ title, onClose, onBack, tall = false, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)

  // "Layout" effects run right away, while the iPhone still counts this as part of your tap.
  // It only opens the keyboard by itself in answer to a tap.
  useLayoutEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  // Runs when the sheet opens, and again when it moves to another step, which has its own title.
  useLayoutEffect(() => {
    const element = dialog.current
    element?.scrollTo(0, 0)
    // A sheet can mark one input with data-focus to have it ready for typing. Otherwise the sheet
    // itself is selected, because the browser would pick the first button and outline it.
    const start = element?.querySelector<HTMLElement>('[data-focus]') ?? element
    start?.focus()
  }, [title])

  // The iPhone's keyboard slides over the page without making it any smaller, which used to push
  // the top of the sheet off the screen. visualViewport is the part you can really see, so this
  // tells the CSS how tall that is and how much of the bottom is covered.
  useLayoutEffect(() => {
    const view = window.visualViewport
    if (!view) return

    const fit = () => {
      if (view.scale > 1.01) return // zoomed in with two fingers, which isn't the keyboard
      const covered = Math.max(0, window.innerHeight - view.height - view.offsetTop)
      dialog.current?.style.setProperty('--visible-height', `${view.height}px`)
      dialog.current?.style.setProperty('--covered', `${covered}px`)
    }
    fit()
    view.addEventListener('resize', fit)
    view.addEventListener('scroll', fit)
    return () => {
      view.removeEventListener('resize', fit)
      view.removeEventListener('scroll', fit)
    }
  }, [])

  return (
    <dialog
      ref={dialog}
      className={tall ? 'sheet tall' : 'sheet'}
      tabIndex={-1} // lets the code above select it, without adding a stop for the Tab key
      aria-label={title}
      onCancel={onClose}
      // The content fills the dialog, so a click on the dialog itself is on the dimmed area around it.
      onClick={(event) => {
        if (event.target === dialog.current) onClose()
      }}
    >
      <div className="sheet-content">
        <header className="sheet-header">
          {onBack && <button type="button" className="sheet-back" onClick={onBack}>Back</button>}
          <h2>{title}</h2>
          <button type="button" className="sheet-close" onClick={onClose}>Done</button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
