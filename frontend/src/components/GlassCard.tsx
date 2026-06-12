import type { ReactNode, HTMLAttributes } from "react"

interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
}

export default function GlassCard({ children, className = "", ...props }: GlassCardProps) {
  return (
    <div
      className={`rounded-md border p-6 backdrop-blur-[18px] ${className}`}
      style={{
        background: "rgba(255, 255, 255, 0.62)",
        borderColor: "var(--color-glass-border)",
        boxShadow: "0 10px 24px rgba(104, 179, 220, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.58)",
      }}
      {...props}
    >
      {children}
    </div>
  )
}
