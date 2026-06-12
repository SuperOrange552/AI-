import { useEffect, useState, useCallback, useRef } from "react"
import { useVoices } from "../contexts/VoiceContext"
import type { VoiceFilters } from "../api/types"
import GlassCard from "../components/GlassCard"
import FilterBar from "../components/FilterBar"
import StatusBadge from "../components/StatusBadge"
import Pagination from "../components/Pagination"

const STATUS_LABELS: Record<number, string> = { 0: "训练中", 1: "可用", 2: "失败" }
const STATUS_COLORS: Record<number, { bg: string; text: string; dot: string }> = {
  0: { bg: "#EFF6FF", text: "#2563EB", dot: "#3B82F6" },
  1: { bg: "#F0FDF4", text: "#16A34A", dot: "#22C55E" },
  2: { bg: "#FEF2F2", text: "#DC2626", dot: "#EF4444" },
}

export default function VoicesPage() {
  const { voices, total, page, pageSize, loading, error, fetchVoices, createVoice } = useVoices()
  const [filterStatus, setFilterStatus] = useState<string>("")
  const [filterName, setFilterName] = useState("")
  const [playingId, setPlayingId] = useState<number | null>(null)
  const [voiceName, setVoiceName] = useState("")
  const [promptText, setPromptText] = useState("")
  const [voiceFile, setVoiceFile] = useState<File | null>(null)
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    const filters: VoiceFilters = { page, page_size: pageSize }
    if (filterStatus) filters.status = Number(filterStatus)
    if (filterName) filters.name = filterName
    fetchVoices(filters)
  }, [page, pageSize, filterStatus, filterName, fetchVoices])

  const handleSearch = useCallback(() => {
    fetchVoices({
      page: 1,
      page_size: pageSize,
      status: filterStatus ? Number(filterStatus) : undefined,
      name: filterName || undefined,
    })
  }, [filterStatus, filterName, pageSize, fetchVoices])

  const handlePlay = useCallback(
    (voiceId: number, url: string | null) => {
      if (!url) return
      if (audioRef.current) {
        audioRef.current.pause()
      }
      if (playingId === voiceId) {
        setPlayingId(null)
        return
      }
      const audio = new Audio(url)
      audioRef.current = audio
      audio.onended = () => setPlayingId(null)
      audio.onerror = () => setPlayingId(null)
      audio.play()
      setPlayingId(voiceId)
    },
    [playingId],
  )

  const handlePageChange = useCallback(
    (p: number, ps: number) => {
      fetchVoices({
        page: p,
        page_size: ps,
        status: filterStatus ? Number(filterStatus) : undefined,
        name: filterName || undefined,
      })
    },
    [filterStatus, filterName, fetchVoices],
  )

  const handleCreateVoice = useCallback(async () => {
    if (!voiceName.trim()) {
      setCreateError("请输入声音名称")
      return
    }
    if (!promptText.trim()) {
      setCreateError("请输入样本音频对应的文字")
      return
    }
    if (!voiceFile) {
      setCreateError("请选择声音样本文件")
      return
    }

    setCreating(true)
    setCreateError(null)
    try {
      await createVoice({ name: voiceName.trim(), prompt_text: promptText.trim(), file: voiceFile })
      setVoiceName("")
      setPromptText("")
      setVoiceFile(null)
      const input = document.getElementById("voice-file-input") as HTMLInputElement | null
      if (input) input.value = ""
    } catch (e) {
      setCreateError((e as Error).message || "创建声音失败")
    } finally {
      setCreating(false)
    }
  }, [createVoice, promptText, voiceFile, voiceName])

  const inputStyle: React.CSSProperties = {
    padding: "8px 12px",
    borderRadius: "12px",
    border: "1px solid var(--color-glass-border)",
    background: "var(--color-input-bg)",
    color: "var(--color-heading)",
    fontSize: "13px",
    outline: "none",
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-black" style={{ color: "var(--color-heading)" }}>
          声音管理
        </h1>
        <p className="text-sm mt-1" style={{ color: "var(--color-body)" }}>
          浏览可用的数字人配音素材
        </p>
      </div>

      <FilterBar>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          style={{ ...inputStyle, width: "auto" }}
        >
          <option value="">全部状态</option>
          <option value="0">训练中</option>
          <option value="1">可用</option>
          <option value="2">失败</option>
        </select>
        <input
          type="text"
          placeholder="搜索声音名称..."
          value={filterName}
          onChange={(e) => setFilterName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSearch()
          }}
          style={{ ...inputStyle, width: "200px" }}
        />
        <button
          onClick={handleSearch}
          className="px-4 py-2 rounded-lg text-sm font-medium text-white"
          style={{ background: "linear-gradient(135deg, #5CC9FF, #46BFFF 52%, #38DFF5)", boxShadow: "0 10px 22px rgba(70,191,255,0.18)" }}
        >
          搜索
        </button>
      </FilterBar>

      {error && (
        <div
          className="mb-4 p-4 rounded-xl text-sm"
          style={{ background: "#FEF2F2", color: "#DC2626", border: "1px solid #FECACA" }}
        >
          {"\u26a0\uFE0F"} {error}
        </div>
      )}

      <GlassCard>
        <h2 className="text-base font-bold mb-3" style={{ color: "var(--color-heading)" }}>
          上传声音样本
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="声音名称"
            value={voiceName}
            onChange={(e) => setVoiceName(e.target.value)}
            style={{ ...inputStyle, width: "100%" }}
          />
          <input
            id="voice-file-input"
            type="file"
            accept="audio/*"
            onChange={(e) => setVoiceFile(e.target.files?.[0] ?? null)}
            style={{ ...inputStyle, width: "100%" }}
          />
          <button
            onClick={handleCreateVoice}
            disabled={creating}
            className="px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50"
            style={{ background: "linear-gradient(135deg, #5CC9FF, #46BFFF 52%, #38DFF5)" }}
          >
            {creating ? "上传中..." : "开始克隆"}
          </button>
        </div>
        <textarea
          value={promptText}
          onChange={(e) => setPromptText(e.target.value)}
          rows={3}
          placeholder="填写样本音频里实际说的话，越准确克隆效果越好"
          style={{ ...inputStyle, width: "100%", marginTop: "12px", resize: "vertical" }}
        />
        {createError && (
          <p className="text-xs mt-2" style={{ color: "#DC2626" }}>
            {createError}
          </p>
        )}
      </GlassCard>

      {loading ? (
        <p className="text-sm py-12 text-center" style={{ color: "var(--color-body)" }}>
          加载中...
        </p>
      ) : voices.length === 0 ? (
        <GlassCard>
          <p className="text-sm py-12 text-center" style={{ color: "var(--color-body)" }}>
            暂无声音素材
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {voices.map((v) => (
            <GlassCard key={v.id}>
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-base font-bold truncate" style={{ color: "var(--color-heading)" }}>
                      {v.name}
                    </h3>
                    {v.type !== null && (
                      <span
                        className="text-xs px-1.5 py-0.5 rounded"
                        style={{ background: "#E0F2FE", color: "#0284C7" }}
                      >
                        {v.type === 0 ? "公共" : "个人"}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs mb-2" style={{ color: "var(--color-body)" }}>
                    <StatusBadge status={v.status} labels={STATUS_LABELS} colors={STATUS_COLORS} />
                    <span>{new Date(v.created_at).toLocaleString("zh-CN")}</span>
                  </div>
                  {v.status_msg && (
                    <p className="text-xs mb-2" style={{ color: "var(--color-body)" }}>
                      {v.status_msg}
                    </p>
                  )}
                </div>
                {v.sample_audio_url && (
                  <button
                    onClick={() => handlePlay(v.id, v.sample_audio_url)}
                    className="flex-shrink-0 ml-3 w-10 h-10 rounded-full flex items-center justify-center text-lg transition-transform hover:scale-110"
                    style={{
                      background: "linear-gradient(135deg, #5CC9FF, #46BFFF 52%, #38DFF5)",
                      color: "#fff",
                      boxShadow: "0 12px 24px rgba(70,191,255,0.2)",
                    }}
                    title={playingId === v.id ? "停止" : "试听"}
                  >
                    {playingId === v.id ? "\u23F8" : "\u25B6"}
                  </button>
                )}
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      <Pagination page={page} pageSize={pageSize} total={total} onChange={handlePageChange} />
    </div>
  )
}
