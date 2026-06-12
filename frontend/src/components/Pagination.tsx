interface PaginationProps {
  page: number
  pageSize: number
  total: number
  onChange: (page: number, pageSize: number) => void
}

export default function Pagination({ page, pageSize, total, onChange }: PaginationProps) {
  const totalPages = Math.ceil(total / pageSize)
  if (totalPages <= 1) return null

  return (
    <div className="mt-5 flex items-center justify-between border-t pt-4" style={{ borderColor: "var(--color-glass-border)" }}>
      <span className="text-sm" style={{ color: "var(--color-body)" }}>
        {total} 条结果，第 {page}/{totalPages} 页
      </span>
      <div className="flex gap-2">
        <button
          disabled={page <= 1}
          onClick={() => onChange(page - 1, pageSize)}
          className="rounded-md px-3.5 py-2 text-sm transition-opacity disabled:opacity-30"
          style={{
            background: "rgba(255,255,255,0.62)",
            border: "1px solid var(--color-glass-border)",
            color: "var(--color-body)",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.75)",
          }}
        >
          上一页
        </button>
        <button
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1, pageSize)}
          className="rounded-md px-3.5 py-2 text-sm transition-opacity disabled:opacity-30"
          style={{
            background: "rgba(255,255,255,0.62)",
            border: "1px solid var(--color-glass-border)",
            color: "var(--color-body)",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.75)",
          }}
        >
          下一页
        </button>
      </div>
    </div>
  )
}

