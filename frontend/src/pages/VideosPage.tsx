import { useCallback, useEffect, useState } from "react"

import type { ShortVideo, VideoFilters } from "../api/types"
import GlassCard from "../components/GlassCard"
import FilterBar from "../components/FilterBar"
import Pagination from "../components/Pagination"
import StatusBadge from "../components/StatusBadge"
import { useVideos } from "../contexts/VideoContext"

const STATUS_LABELS: Record<number, string> = { 0: "生成中", 1: "已生成", 2: "失败" }
const STATUS_COLORS: Record<number, { bg: string; text: string; dot: string }> = {
  0: { bg: "#EFF6FF", text: "#2563EB", dot: "#3B82F6" },
  1: { bg: "#F0FDF4", text: "#16A34A", dot: "#22C55E" },
  2: { bg: "#FEF2F2", text: "#DC2626", dot: "#EF4444" },
}
const TYPE_LABELS: Record<number, string> = { 0: "创作", 1: "混剪" }

export default function VideosPage() {
  const { videos, total, page, pageSize, loading, error, fetchVideos, deleteVideo } = useVideos()
  const [filterName, setFilterName] = useState("")
  const [filterStartTime, setFilterStartTime] = useState("")
  const [filterEndTime, setFilterEndTime] = useState("")
  const [filterType, setFilterType] = useState<string>("")
  const [filterStatus, setFilterStatus] = useState<string>("")
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [downloadingId, setDownloadingId] = useState<number | null>(null)

  useEffect(() => {
    const filters: VideoFilters = { page, page_size: pageSize }
    if (filterName) filters.name = filterName
    if (filterStartTime) filters.start_time = new Date(filterStartTime).toISOString()
    if (filterEndTime) filters.end_time = new Date(filterEndTime).toISOString()
    if (filterType) filters.video_type = Number(filterType)
    if (filterStatus) filters.status = Number(filterStatus)
    fetchVideos(filters)
  }, [fetchVideos, filterEndTime, filterName, filterStartTime, filterStatus, filterType, page, pageSize])

  const handleSearch = useCallback(() => {
    fetchVideos({
      page: 1,
      page_size: pageSize,
      name: filterName || undefined,
      start_time: filterStartTime ? new Date(filterStartTime).toISOString() : undefined,
      end_time: filterEndTime ? new Date(filterEndTime).toISOString() : undefined,
      video_type: filterType ? Number(filterType) : undefined,
      status: filterStatus ? Number(filterStatus) : undefined,
    })
  }, [fetchVideos, filterEndTime, filterName, filterStartTime, filterStatus, filterType, pageSize])

  const handleDelete = useCallback(async (id: number) => {
    try {
      await deleteVideo(id)
    } finally {
      setDeletingId(null)
    }
  }, [deleteVideo])

  const handleDownload = useCallback(async (video: ShortVideo) => {
    if (!video.video_url) {
      return
    }
    setDownloadingId(video.id)
    try {
      window.open(video.video_url, "_blank", "noopener,noreferrer")
    } finally {
      setDownloadingId(null)
    }
  }, [])

  const handlePageChange = useCallback((nextPage: number, nextPageSize: number) => {
    fetchVideos({
      page: nextPage,
      page_size: nextPageSize,
      name: filterName || undefined,
      start_time: filterStartTime ? new Date(filterStartTime).toISOString() : undefined,
      end_time: filterEndTime ? new Date(filterEndTime).toISOString() : undefined,
      video_type: filterType ? Number(filterType) : undefined,
      status: filterStatus ? Number(filterStatus) : undefined,
    })
  }, [fetchVideos, filterEndTime, filterName, filterStartTime, filterStatus, filterType])

  const inputStyle: React.CSSProperties = {
    padding: "8px 12px",
    borderRadius: "8px",
    border: "1px solid var(--color-glass-border)",
    background: "rgba(255,255,255,0.6)",
    color: "var(--color-heading)",
    fontSize: "13px",
    outline: "none",
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-black" style={{ color: "var(--color-heading)" }}>视频管理</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--color-body)" }}>管理已生成的短视频，支持筛选、预览和删除</p>
      </div>

      <FilterBar>
        <input type="text" placeholder="视频名称..." value={filterName} onChange={e => setFilterName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") handleSearch() }} style={{ ...inputStyle, width: "160px" }} />
        <input type="datetime-local" value={filterStartTime} onChange={e => setFilterStartTime(e.target.value)} style={{ ...inputStyle, width: "auto" }} title="开始时间" />
        <input type="datetime-local" value={filterEndTime} onChange={e => setFilterEndTime(e.target.value)} style={{ ...inputStyle, width: "auto" }} title="结束时间" />
        <select value={filterType} onChange={e => setFilterType(e.target.value)} style={{ ...inputStyle, width: "auto" }}>
          <option value="">全部类型</option>
          <option value="0">创作</option>
          <option value="1">混剪</option>
        </select>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ ...inputStyle, width: "auto" }}>
          <option value="">全部状态</option>
          <option value="0">生成中</option>
          <option value="1">已生成</option>
          <option value="2">失败</option>
        </select>
        <button onClick={handleSearch} className="rounded-lg px-4 py-2 text-sm font-medium text-white" style={{ background: "var(--color-primary)" }}>
          搜索
        </button>
      </FilterBar>

      {error && (
        <div className="mb-4 rounded-xl border p-4 text-sm" style={{ background: "#FEF2F2", color: "#DC2626", borderColor: "#FECACA" }}>
          {error}
        </div>
      )}

      {loading ? (
        <p className="py-12 text-center text-sm" style={{ color: "var(--color-body)" }}>加载中...</p>
      ) : videos.length === 0 ? (
        <GlassCard>
          <p className="py-12 text-center text-sm" style={{ color: "var(--color-body)" }}>暂无视频</p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {videos.map(video => (
            <GlassCard key={video.id}>
              <div className="flex gap-4">
                <div
                  className="h-16 w-24 flex-shrink-0 rounded-lg bg-cover bg-center"
                  style={{
                    backgroundImage: video.video_cover ? `url(${video.video_cover})` : "none",
                    backgroundColor: video.video_cover ? undefined : "#E2E8F0",
                  }}
                />
                <div className="min-w-0 flex-1">
                  <h3 className="mb-1 truncate text-sm font-bold" style={{ color: "var(--color-heading)" }}>{video.title}</h3>
                  <div className="mb-1 flex items-center gap-2">
                    <StatusBadge status={video.status} labels={STATUS_LABELS} colors={STATUS_COLORS} />
                    <span className="rounded px-1.5 py-0.5 text-xs" style={{ background: "#E0F2FE", color: "#0284C7" }}>
                      {TYPE_LABELS[video.type] ?? video.type}
                    </span>
                  </div>
                  <div className="text-xs" style={{ color: "var(--color-body)" }}>
                    {new Date(video.created_at).toLocaleString("zh-CN")}
                  </div>
                </div>
                <div className="flex flex-shrink-0 flex-col gap-2">
                  {video.status === 1 && (
                    <button
                      onClick={() => handleDownload(video)}
                      disabled={downloadingId === video.id}
                      className="rounded-lg px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50"
                      style={{ color: "var(--color-primary)", background: "#EFF6FF", border: "1px solid #BFDBFE" }}
                    >
                      {downloadingId === video.id ? "打开中..." : "下载"}
                    </button>
                  )}
                  <button
                    onClick={() => setDeletingId(video.id)}
                    className="rounded-lg px-3 py-1.5 text-xs font-medium"
                    style={{ color: "#DC2626", border: "1px solid #FECACA", background: "#FEF2F2" }}
                  >
                    删除
                  </button>
                </div>
              </div>

              {deletingId === video.id && (
                <div className="mt-3 flex items-center justify-end gap-2 border-t pt-3" style={{ borderColor: "var(--color-glass-border)" }}>
                  <span className="text-xs" style={{ color: "#DC2626" }}>确认删除？</span>
                  <button onClick={() => handleDelete(video.id)} className="rounded-lg px-3 py-1 text-xs font-medium text-white" style={{ background: "#DC2626" }}>
                    确认
                  </button>
                  <button onClick={() => setDeletingId(null)} className="rounded-lg px-3 py-1 text-xs font-medium" style={{ background: "var(--color-glass-bg)", border: "1px solid var(--color-glass-border)" }}>
                    取消
                  </button>
                </div>
              )}
            </GlassCard>
          ))}
        </div>
      )}

      <Pagination page={page} pageSize={pageSize} total={total} onChange={handlePageChange} />
    </div>
  )
}
