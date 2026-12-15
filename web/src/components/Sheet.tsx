import { useEffect, useRef, type ReactNode } from 'react'

type Props = { title: string; onClose: () => void; children: ReactNode }

// A panel that slides up over the home screen. <dialog> is the browser's own pop-up: it keeps
// the keyboard and screen readers inside it, and closes with Escape.
export function Sheet({ title, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="sheet"
      aria-label={title}
      onCancel={onClose}
      // The content fills the dialog, so a click on the dialog itself is on the dimmed area around it.
      onClick={(event) => {
        if (event.target === dialog.current) onClose()
      }}
    >
      <div className="sheet-content">
        <header className="sheet-header">
          <h2>{title}</h2>
          <button type="button" className="sheet-close" onClick={onClose}>Done</button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
