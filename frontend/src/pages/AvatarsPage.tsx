import { useEffect, useState, useCallback } from "react"
import { useAvatars } from "../contexts/AvatarContext"
import type { AvatarCreatePayload, AvatarFilters, AvatarQualityReport } from "../api/types"
import GlassCard from "../components/GlassCard"
import Modal from "../components/Modal"
import FilterBar from "../components/FilterBar"
import StatusBadge from "../components/StatusBadge"
import Pagination from "../components/Pagination"

const STATUS_LABELS: Record<number, string> = { 0: "训练中", 1: "已完成", 2: "失败" }
const STATUS_COLORS: Record<number, { bg: string; text: string; dot: string }> = {
  0: { bg: "#EFF6FF", text: "#2563EB", dot: "#3B82F6" },
  1: { bg: "#F0FDF4", text: "#16A34A", dot: "#22C55E" },
  2: { bg: "#FEF2F2", text: "#DC2626", dot: "#EF4444" },
}
const TYPE_LABELS: Record<number, string> = { 0: "公共", 1: "个人" }
const QUALITY_STATUS_LABELS: Record<AvatarQualityReport["status"], string> = {
  pass: "质检通过",
  warn: "可训练，但有风险",
  fail: "质检未通过",
}
const QUALITY_STATUS_COLORS: Record<AvatarQualityReport["status"], string> = {
  pass: "#16A34A",
  warn: "#D97706",
  fail: "#DC2626",
}

export default function AvatarsPage() {
  const { avatars, total, page, pageSize, loading, error, fetchAvatars, createAvatar, deleteAvatar } = useAvatars()

  // Filters
  const [filterType, setFilterType] = useState<string>("")
  const [filterName, setFilterName] = useState("")
  const [filterStatus, setFilterStatus] = useState<string>("")

  // Create modal
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState("")
  const [newType, setNewType] = useState(1)
  const [newVideoPath, setNewVideoPath] = useState("")
  const [newDesc, setNewDesc] = useState("")
  const [creating, setCreating] = useState(false)
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [qualityChecking, setQualityChecking] = useState(false)
  const [qualityReport, setQualityReport] = useState<AvatarQualityReport | null>(null)
  const [qualityError, setQualityError] = useState<string | null>(null)

  // Delete state
  const [deletingId, setDeletingId] = useState<number | null>(null)

  useEffect(() => {
    const filters: AvatarFilters = { page, page_size: pageSize }
    if (filterType) filters.type = Number(filterType)
    if (filterName) filters.name = filterName
    if (filterStatus) filters.status = Number(filterStatus)
    fetchAvatars(filters)
  }, [page, pageSize, filterType, filterName, filterStatus, fetchAvatars])

  const handleSearch = useCallback(() => {
    fetchAvatars({
      page: 1,
      page_size: pageSize,
      type: filterType ? Number(filterType) : undefined,
      name: filterName || undefined,
      status: filterStatus ? Number(filterStatus) : undefined,
    })
  }, [filterType, filterName, filterStatus, pageSize, fetchAvatars])


  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setUploadFile(file)
      setNewVideoPath(file.name)
      setQualityReport(null)
      setQualityError(null)
    }
  }, [])

  const handleUpload = useCallback(async (): Promise<string | null> => {
    if (!uploadFile) return null
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append("file", uploadFile)
      const res = await fetch("/api/file-deal/upload/video", { method: "POST", body: formData })
      const json = await res.json()
      return json.data?.file_path || null
    } catch (e) {
      console.error("upload failed", e)
      return null
    } finally {
      setUploading(false)
    }
  }, [uploadFile])

  const handleQualityCheck = useCallback(async (): Promise<AvatarQualityReport | null> => {
    if (!uploadFile) {
      setQualityError("请先选择训练视频")
      return null
    }
    setQualityChecking(true)
    setQualityError(null)
    try {
      const formData = new FormData()
      formData.append("file", uploadFile)
      const res = await fetch("/api/digital-human-avatars/quality-check", {
        method: "POST",
        body: formData,
      })
      const json = await res.json()
      if (!res.ok || json.code !== 200) {
        throw new Error(json.message || `HTTP ${res.status}`)
      }
      setQualityReport(json.data)
      return json.data
    } catch (e) {
      const message = e instanceof Error ? e.message : "训练视频质检失败"
      setQualityError(message)
      setQualityReport(null)
      return null
    } finally {
      setQualityChecking(false)
    }
  }, [uploadFile])

  const handleCreate = useCallback(async () => {
    if (!newName.trim()) return
    if (!uploadFile && !newVideoPath.trim()) return
    setCreating(true)
    try {
      let videoPath = newVideoPath.trim()
      if (uploadFile) {
        const report = qualityReport || (await handleQualityCheck())
        if (!report) return
        if (report.status === "fail") {
          setQualityError("视频质检未通过，请根据提示重新录制或更换视频")
          return
        }
        const uploaded = await handleUpload()
        if (!uploaded) return
        videoPath = uploaded
      }
      const payload: AvatarCreatePayload = { name: newName.trim(), type: newType, video_path: videoPath }
      if (newDesc.trim()) payload.description = newDesc.trim()
      await createAvatar(payload)
      setShowCreate(false)
      setNewName("")
      setNewVideoPath("")
      setNewDesc("")
      setNewType(1)
      setUploadFile(null)
      setQualityReport(null)
      setQualityError(null)
    } catch (e) {
      const message = e instanceof Error ? e.message : "创建数字人形象失败"
      setQualityError(message)
    } finally {
      setCreating(false)
    }
  }, [newName, newType, newVideoPath, newDesc, uploadFile, qualityReport, handleQualityCheck, handleUpload, createAvatar])

  const handleDelete = useCallback(
    async (id: number) => {
      try {
        await deleteAvatar(id)
      } finally {
        setDeletingId(null)
      }
    },
    [deleteAvatar],
  )

  const handlePageChange = useCallback(
    (p: number, ps: number) => {
      fetchAvatars({
        page: p,
        page_size: ps,
        type: filterType ? Number(filterType) : undefined,
        name: filterName || undefined,
        status: filterStatus ? Number(filterStatus) : undefined,
      })
    },
    [filterType, filterName, filterStatus, fetchAvatars],
  )

  const commonInputStyle: React.CSSProperties = {
    padding: "8px 12px",
    borderRadius: "12px",
    border: "1px solid var(--color-glass-border)",
    background: "var(--color-input-bg)",
    color: "var(--color-heading)",
    fontSize: "13px",
    outline: "none",
    width: "100%",
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-black" style={{ color: "var(--color-heading)" }}>
            形象管理
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--color-body)" }}>
            管理数字人形象，上传视频素材进行 AI 克隆
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="px-5 py-2.5 rounded-xl text-white font-semibold text-sm transition-transform hover:scale-105"
          style={{
            background: "linear-gradient(135deg, #5CC9FF, #46BFFF 52%, #38DFF5)",
            boxShadow: "0 12px 24px rgba(70,191,255,0.24)",
          }}
        >
          + 创建形象
        </button>
      </div>

      {/* Filter bar */}
      <FilterBar>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          style={{ ...commonInputStyle, width: "auto" }}
        >
          <option value="">全部类型</option>
          <option value="0">公共</option>
          <option value="1">个人</option>
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          style={{ ...commonInputStyle, width: "auto" }}
        >
          <option value="">全部状态</option>
          <option value="0">训练中</option>
          <option value="1">已完成</option>
          <option value="2">失败</option>
        </select>
        <input
          type="text"
          placeholder="搜索形象名称..."
          value={filterName}
          onChange={(e) => setFilterName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSearch()
          }}
          style={{ ...commonInputStyle, width: "200px" }}
        />
        <button
          onClick={handleSearch}
          className="px-4 py-2 rounded-lg text-sm font-medium"
          style={{ background: "linear-gradient(135deg, #5CC9FF, #46BFFF 52%, #38DFF5)", color: "#fff", boxShadow: "0 10px 22px rgba(70,191,255,0.18)" }}
        >
          搜索
        </button>
      </FilterBar>

      {/* Error */}
      {error && (
        <div
          className="mb-4 p-4 rounded-xl text-sm"
          style={{ background: "#FEF2F2", color: "#DC2626", border: "1px solid #FECACA" }}
        >
          ⚠️ {error}
        </div>
      )}

      {/* Avatar list */}
      {loading ? (
        <p className="text-sm py-12 text-center" style={{ color: "var(--color-body)" }}>
          加载中...
        </p>
      ) : avatars.length === 0 ? (
        <GlassCard>
          <p className="text-sm py-12 text-center" style={{ color: "var(--color-body)" }}>
            暂无形象，点击"创建形象"开始
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {avatars.map((a) => (
            <GlassCard key={a.id}>
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-base font-bold truncate" style={{ color: "var(--color-heading)" }}>
                      {a.name}
                    </h3>
                    {a.type !== null && (
                      <span
                        className="text-xs px-1.5 py-0.5 rounded"
                        style={{ background: "#E0F2FE", color: "#0284C7" }}
                      >
                        {TYPE_LABELS[a.type] ?? a.type}
                      </span>
                    )}
                  </div>
                  {a.description && (
                    <p className="text-xs mb-2 line-clamp-2" style={{ color: "var(--color-body)" }}>
                      {a.description}
                    </p>
                  )}
                  <div className="flex items-center gap-3 text-xs" style={{ color: "var(--color-body)" }}>
                    <StatusBadge
                      status={a.status ?? 0}
                      labels={STATUS_LABELS}
                      colors={STATUS_COLORS}
                    />
                    <span>{new Date(a.created_at).toLocaleString("zh-CN")}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                  <button
                    onClick={() => setDeletingId(a.id)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
                    style={{
                      color: "#DC2626",
                      border: "1px solid #FECACA",
                      background: "#FEF2F2",
                    }}
                  >
                    删除
                  </button>
                </div>
              </div>
              {/* Inline delete confirm */}
              {deletingId === a.id && (
                <div
                  className="mt-3 pt-3 border-t flex items-center justify-end gap-2"
                  style={{ borderColor: "var(--color-glass-border)" }}
                >
                  <span className="text-xs" style={{ color: "#DC2626" }}>
                    确认删除？
                  </span>
                  <button
                    onClick={() => handleDelete(a.id)}
                    className="px-3 py-1 rounded-lg text-xs font-medium text-white"
                    style={{ background: "#DC2626" }}
                  >
                    确认
                  </button>
                  <button
                    onClick={() => setDeletingId(null)}
                    className="px-3 py-1 rounded-lg text-xs font-medium"
                    style={{
                      background: "var(--color-glass-bg)",
                      border: "1px solid var(--color-glass-border)",
                    }}
                  >
                    取消
                  </button>
                </div>
              )}
            </GlassCard>
          ))}
        </div>
      )}

      {/* Pagination */}
      <Pagination page={page} pageSize={pageSize} total={total} onChange={handlePageChange} />

      {/* Create Modal */}
      <Modal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="创建数字人形象"
        footer={
          <>
            <button
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 rounded-lg text-sm"
              style={{
                background: "var(--color-glass-bg)",
                border: "1px solid var(--color-glass-border)",
                color: "var(--color-body)",
              }}
            >
              取消
            </button>
            <button
              onClick={handleCreate}
              disabled={creating || uploading || qualityChecking || !newName.trim()}
              className="px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50"
              style={{ background: "linear-gradient(135deg, #5CC9FF, #46BFFF 52%, #38DFF5)" }}
            >
              {creating ? "创建中..." : "确认创建"}
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-heading)" }}>
              形象名称 *
            </label>
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="例如：张三"
              style={commonInputStyle}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-heading)" }}>
              形象类型
            </label>
            <select value={newType} onChange={(e) => setNewType(Number(e.target.value))} style={commonInputStyle}>
              <option value={1}>个人</option>
              <option value={0}>公共</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-heading)" }}>
              训练视频 *
            </label>
            <input
              type="file"
              accept="video/mp4,video/mov"
              onChange={handleFileChange}
              style={commonInputStyle}
            />
            {uploadFile && (
              <p className="text-xs mt-1" style={{ color: "var(--color-body)" }}>
                selected file: {uploadFile.name} ({(uploadFile.size / 1024 / 1024).toFixed(1)} MB)
              </p>
            )}
            <div className="text-xs mt-1" style={{ color: "var(--color-muted)" }}>
              support .mp4, .mov, max 1GB, 3-5min, full face, clear voice, no bgm
            </div>
            {uploadFile && (
              <div className="mt-3 rounded-xl p-3" style={{ border: "1px solid var(--color-glass-border)", background: "rgba(255,255,255,0.55)" }}>
                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs" style={{ color: "var(--color-body)" }}>
                    创建前建议先检查人脸、清晰度、背景稳定性
                  </div>
                  <button
                    type="button"
                    onClick={handleQualityCheck}
                    disabled={qualityChecking || creating || uploading}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium text-white disabled:opacity-50"
                    style={{ background: "linear-gradient(135deg, #5CC9FF, #46BFFF 52%, #38DFF5)" }}
                  >
                    {qualityChecking ? "质检中..." : "质检视频"}
                  </button>
                </div>
                {qualityError && (
                  <div className="mt-2 text-xs" style={{ color: "#DC2626" }}>
                    {qualityError}
                  </div>
                )}
                {qualityReport && (
                  <div className="mt-2 text-xs" style={{ color: "var(--color-body)" }}>
                    <div className="flex items-center gap-2">
                      <span style={{ color: QUALITY_STATUS_COLORS[qualityReport.status], fontWeight: 700 }}>
                        {QUALITY_STATUS_LABELS[qualityReport.status]}
                      </span>
                      <span>评分：{qualityReport.score}</span>
                      {qualityReport.summary.duration !== undefined && (
                        <span>时长：{qualityReport.summary.duration}s</span>
                      )}
                      {qualityReport.summary.face_pass_rate !== undefined && (
                        <span>人脸检出：{Math.round(qualityReport.summary.face_pass_rate * 100)}%</span>
                      )}
                    </div>
                    {qualityReport.blocking_reasons.length > 0 && (
                      <ul className="mt-2 list-disc pl-4" style={{ color: "#DC2626" }}>
                        {qualityReport.blocking_reasons.map((item, index) => (
                          <li key={`blocking-${index}`}>{item}</li>
                        ))}
                      </ul>
                    )}
                    {qualityReport.warnings.length > 0 && (
                      <ul className="mt-2 list-disc pl-4" style={{ color: "#D97706" }}>
                        {qualityReport.warnings.map((item, index) => (
                          <li key={`warning-${index}`}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-heading)" }}>
              描述
            </label>
            <textarea
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              rows={2}
              placeholder="可选描述..."
              style={{ ...commonInputStyle, resize: "vertical" }}
            />
          </div>
        </div>
      </Modal>
    </div>
  )
}
