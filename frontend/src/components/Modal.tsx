import type { ReactNode } from "react"
import { useEffect } from "react"

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
}

export default function Modal({ open, onClose, title, children, footer }: ModalProps) {
  useEffect(() => {
    if (!open) return
    const handleEsc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose() }
    document.addEventListener("keydown", handleEsc)
    return () => document.removeEventListener("keydown", handleEsc)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 backdrop-blur-sm" style={{
        background: "rgba(180, 220, 245, 0.22)",
      }} />
      <div
        className="relative z-10 rounded-md p-6 w-full max-w-lg max-h-[85vh] overflow-auto"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "linear-gradient(180deg, rgba(255,255,255,0.92), rgba(230,245,255,0.88))",
          backdropFilter: "blur(20px)",
          border: "1px solid var(--color-glass-border)",
          boxShadow: "0 30px 70px rgba(121, 190, 228, 0.22), inset 0 1px 0 rgba(255,255,255,0.8)",
        }}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold" style={{ color: "var(--color-heading)" }}>{title}</h2>
          <button onClick={onClose} className="text-xl leading-none opacity-50 hover:opacity-100 transition-opacity" style={{ color: "var(--color-body)" }}>&times;</button>
        </div>
        <div>{children}</div>
        {footer && <div className="mt-6 flex justify-end gap-3">{footer}</div>}
      </div>
    </div>
  )
}

