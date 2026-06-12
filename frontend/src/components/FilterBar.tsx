import type { ReactNode } from "react"

export default function FilterBar({ children }: { children: ReactNode }) {
  return (
    <div
      className="flex flex-wrap items-center gap-3 mb-6 p-4 rounded-md backdrop-blur-[18px]"
      style={{
        background: "linear-gradient(180deg, rgba(255,255,255,0.8), rgba(232,246,255,0.7))",
        border: "1px solid var(--color-glass-border)",
        boxShadow: "0 16px 34px rgba(135, 199, 230, 0.12), inset 0 1px 0 rgba(255,255,255,0.7)",
      }}
    >
      {children}
    </div>
  )
}

