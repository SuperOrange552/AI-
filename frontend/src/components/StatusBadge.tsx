interface StatusBadgeProps {
  status: number
  labels: Record<number, string>
  colors: Record<number, { bg: string; text: string; dot: string }>
}

export default function StatusBadge({ status, labels, colors }: StatusBadgeProps) {
  const c = colors[status] ?? { bg: "#F1F5F9", text: "#64748B", dot: "#94A3B8" }
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold"
      style={{
        background: c.bg,
        color: c.text,
        border: "1px solid rgba(255,255,255,0.55)",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.42)",
      }}
    >
      <span className="w-1.5 h-1.5 rounded-md" style={{ background: c.dot }} />
      {labels[status] ?? "未知"}
    </span>
  )
}

