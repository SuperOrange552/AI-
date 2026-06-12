import type { ReactNode, HTMLAttributes } from "react"

interface StatCardProps {
  label: string
  value: number | string
  icon: string
  accentColor: string
}

export default function StatCard({ label, value, icon, accentColor }: StatCardProps) {
  return (
    <div
      className="rounded-md p-6 backdrop-blur-[18px] flex items-center gap-4"
      style={{
        background: "linear-gradient(180deg, rgba(255,255,255,0.85), rgba(225,244,255,0.74))",
        border: "1px solid var(--color-glass-border)",
        boxShadow: "0 10px 24px rgba(126, 194, 230, 0.11), inset 0 1px 0 rgba(255, 255, 255, 0.72)",
      }}
    >
      <div
        className="w-14 h-14 rounded-md flex items-center justify-center text-2xl flex-shrink-0"
        style={{
          background: `linear-gradient(135deg, ${accentColor}24, rgba(255,255,255,0.7))`,
          color: accentColor,
          boxShadow: `0 10px 24px ${accentColor}20`,
        }}
      >
        {icon}
      </div>
      <div>
        <div className="text-3xl font-black tracking-[-0.05em]" style={{ color: accentColor }}>{value}</div>
        <div className="text-sm font-medium" style={{ color: "var(--color-body)" }}>{label}</div>
      </div>
    </div>
  )
}
