import { useCallback, useEffect, useMemo, useState } from "react"
import { useSearchParams } from "react-router-dom"
import GlassCard from "../components/GlassCard"
import StatusBadge from "../components/StatusBadge"
import type { ApiResponse, MediaAsset, PaginatedData } from "../api/types"

const STATUS_LABELS: Record<number, string> = { 0: "处理中", 1: "可用", 2: "失败" }
const STATUS_COLORS: Record<number, { bg: string; text: string; dot: string }> = {
  0: { bg: "#EFF6FF", text: "#2563EB", dot: "#3B82F6" },
  1: { bg: "#F0FDF4", text: "#16A34A", dot: "#22C55E" },
  2: { bg: "#FEF2F2", text: "#DC2626", dot: "#EF4444" },
}

async function readApi<T>(res: Response): Promise<T> {
  const json: ApiResponse<T> = await res.json()
  if (!res.ok || json.code !== 200) {
    throw new Error(json.message || `HTTP ${res.status}`)
  }
  return json.data
}

export default function MediaAssetsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [assets, setAssets] = useState<MediaAsset[]>([])
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [linkUrl, setLinkUrl] = useState("")
  const [linkName, setLinkName] = useState("")
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [audioFile, setAudioFile] = useState<File | null>(null)

  const hasRunningTask = useMemo(() => assets.some((item) => item.status === 0), [assets])

  useEffect(() => {
    const url = searchParams.get("url")
    const name = searchParams.get("name")
    if (!url) return
    setLinkUrl(url)
    if (name) setLinkName(name)
    setSearchParams({}, { replace: true })
  }, [searchParams, setSearchParams])

  const fetchAssets = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/media-assets/?page=1&page_size=20")
      const data = await readApi<PaginatedData<MediaAsset>>(res)
      setAssets(data.items)
    } catch (e) {
      setError((e as Error).message || "素材列表加载失败")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAssets()
  }, [fetchAssets])

  useEffect(() => {
    if (!hasRunningTask) return
    const timer = window.setInterval(fetchAssets, 4000)
    return () => window.clearInterval(timer)
  }, [fetchAssets, hasRunningTask])

  const uploadAsset = useCallback(
    async (kind: "video" | "audio") => {
      const file = kind === "video" ? videoFile : audioFile
      if (!file) return
      setBusy(true)
      setError(null)
      try {
        const form = new FormData()
        form.set("file", file)
        form.set("name", file.name)
        const res = await fetch(`/api/media-assets/upload/${kind}`, { method: "POST", body: form })
        await readApi<MediaAsset>(res)
        if (kind === "video") setVideoFile(null)
        if (kind === "audio") setAudioFile(null)
        await fetchAssets()
      } catch (e) {
        setError((e as Error).message || "上传失败")
      } finally {
        setBusy(false)
      }
    },
    [audioFile, fetchAssets, videoFile],
  )

  const importLink = useCallback(async () => {
    if (!linkUrl.trim()) return
    setBusy(true)
    setError(null)
    try {
      const res = await fetch("/api/media-assets/import-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: linkUrl.trim(), name: linkName.trim() || undefined }),
      })
      await readApi<MediaAsset>(res)
      setLinkUrl("")
      setLinkName("")
      await fetchAssets()
    } catch (e) {
      setError((e as Error).message || "链接导入失败")
    } finally {
      setBusy(false)
    }
  }, [fetchAssets, linkName, linkUrl])

  const runAction = useCallback(
    async (assetId: number, action: "extract-audio" | "enhance-vocal" | "transcribe") => {
      setBusy(true)
      setError(null)
      try {
        const res = await fetch(`/api/media-assets/${assetId}/${action}`, { method: "POST" })
        await readApi<MediaAsset>(res)
        await fetchAssets()
      } catch (e) {
        setError((e as Error).message || "任务提交失败")
      } finally {
        setBusy(false)
      }
    },
    [fetchAssets],
  )

  const cloneVoice = useCallback(
    async (asset: MediaAsset) => {
      const name = window.prompt("请输入声音名称", `${asset.name} 声音`)
      if (!name) return
      const promptText = window.prompt("请输入这段音频实际说的话，越准确克隆效果越好", asset.transcript_text || "")
      if (!promptText) return
      setBusy(true)
      try {
        const res = await fetch(`/api/media-assets/${asset.id}/clone-voice`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, prompt_text: promptText, source: asset.vocal_path ? "vocal" : "audio" }),
        })
        await readApi<{ voice_id: number }>(res)
        await fetchAssets()
      } catch (e) {
        setError((e as Error).message || "声音克隆提交失败")
      } finally {
        setBusy(false)
      }
    },
    [fetchAssets],
  )

  const cloneAvatar = useCallback(
    async (asset: MediaAsset) => {
      const name = window.prompt("请输入数字人形象名称", `${asset.name} 数字人`)
      if (!name) return
      setBusy(true)
      try {
        const res = await fetch(`/api/media-assets/${asset.id}/clone-avatar`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, type: 1 }),
        })
        await readApi<{ avatar_id: number }>(res)
        await fetchAssets()
      } catch (e) {
        setError((e as Error).message || "数字人克隆提交失败")
      } finally {
        setBusy(false)
      }
    },
    [fetchAssets],
  )

  const copyTranscript = useCallback(async (text: string | null) => {
    if (!text) return
    await navigator.clipboard.writeText(text)
  }, [])

  const inputStyle: React.CSSProperties = {
    padding: "14px 16px",
    borderRadius: "16px",
    border: "1px solid var(--color-glass-border)",
    background: "var(--color-input-bg)",
    color: "var(--color-heading)",
    fontSize: "15px",
    outline: "none",
    width: "100%",
  }

  const buttonStyle: React.CSSProperties = {
    background: "linear-gradient(135deg, #5CC9FF, #46BFFF 52%, #38DFF5)",
    color: "#fff",
    boxShadow: "0 10px 22px rgba(70,191,255,0.18)",
  }

  return (
    <div className="mx-auto w-full max-w-[1760px]">
      <div className="mb-8">
        <h1 className="text-[34px] font-black leading-tight" style={{ color: "var(--color-heading)" }}>素材工作台</h1>
        <p className="mt-2 text-base" style={{ color: "var(--color-body)" }}>
          从链接、视频或音频开始，提取声音、增强人声、生成字幕，再接入声音克隆和数字人克隆。
        </p>
      </div>

      {error && (
        <div className="mb-4 rounded-md p-4 text-sm" style={{ background: "#FEF2F2", color: "#DC2626", border: "1px solid #FECACA" }}>
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 2xl:grid-cols-[1.25fr_1fr_1fr]">
        <GlassCard className="min-h-[230px] p-8">
          <div className="mb-5">
            <h2 className="text-xl font-black" style={{ color: "var(--color-heading)" }}>链接导入视频</h2>
            <p className="mt-1 text-sm" style={{ color: "var(--color-body)" }}>粘贴抖音、视频号或公开视频链接，自动进入素材处理流程。</p>
          </div>
          <div className="grid gap-4 xl:grid-cols-[0.78fr_1.22fr]">
            <input value={linkName} onChange={(e) => setLinkName(e.target.value)} placeholder="素材名称，可不填" style={inputStyle} />
            <input value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="粘贴抖音、视频号或普通视频链接" style={inputStyle} />
            <button disabled={busy || !linkUrl.trim()} onClick={importLink} className="min-h-12 rounded-md px-6 text-base font-black disabled:opacity-50 xl:col-span-2" style={buttonStyle}>开始下载</button>
          </div>
        </GlassCard>

        <GlassCard className="min-h-[230px] p-8">
          <div className="mb-5">
            <h2 className="text-xl font-black" style={{ color: "var(--color-heading)" }}>上传视频素材</h2>
            <p className="mt-1 text-sm" style={{ color: "var(--color-body)" }}>本地视频可直接保存到素材库，后续提取音频或生成字幕。</p>
          </div>
          <div className="space-y-4">
            <input type="file" accept="video/mp4,video/quicktime,.mp4,.mov" onChange={(e) => setVideoFile(e.target.files?.[0] ?? null)} style={inputStyle} />
            <button disabled={busy || !videoFile} onClick={() => uploadAsset("video")} className="min-h-12 w-full rounded-md px-6 text-base font-black disabled:opacity-50" style={buttonStyle}>保存视频</button>
          </div>
        </GlassCard>

        <GlassCard className="min-h-[230px] p-8">
          <div className="mb-5">
            <h2 className="text-xl font-black" style={{ color: "var(--color-heading)" }}>上传音频素材</h2>
            <p className="mt-1 text-sm" style={{ color: "var(--color-body)" }}>上传音频后可做人声增强、字幕识别或声音克隆准备。</p>
          </div>
          <div className="space-y-4">
            <input type="file" accept="audio/*,.mp3,.wav,.m4a,.aac,.flac" onChange={(e) => setAudioFile(e.target.files?.[0] ?? null)} style={inputStyle} />
            <button disabled={busy || !audioFile} onClick={() => uploadAsset("audio")} className="min-h-12 w-full rounded-md px-6 text-base font-black disabled:opacity-50" style={buttonStyle}>保存音频</button>
          </div>
        </GlassCard>
      </div>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-2xl font-black" style={{ color: "var(--color-heading)" }}>素材列表</h2>
        <button onClick={fetchAssets} className="rounded-md px-5 py-3 text-sm font-bold" style={{ background: "rgba(255,255,255,0.62)", border: "1px solid var(--color-glass-border)", color: "var(--color-heading)" }}>刷新</button>
      </div>

      {loading ? (
        <p className="py-12 text-center text-sm" style={{ color: "var(--color-body)" }}>加载中...</p>
      ) : assets.length === 0 ? (
        <GlassCard><p className="py-12 text-center text-sm" style={{ color: "var(--color-body)" }}>暂无素材，先导入链接或上传文件。</p></GlassCard>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-5 2xl:grid-cols-2">
          {assets.map((asset) => (
            <GlassCard key={asset.id}>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-base font-bold" style={{ color: "var(--color-heading)" }}>{asset.name}</h3>
                    <StatusBadge status={asset.status} labels={STATUS_LABELS} colors={STATUS_COLORS} />
                  </div>
                  <p className="mt-1 text-xs" style={{ color: "var(--color-body)" }}>{asset.media_type} · {new Date(asset.created_at).toLocaleString("zh-CN")}</p>
                  {asset.status_msg && <p className="mt-2 text-xs leading-5" style={{ color: asset.status === 2 ? "#DC2626" : "var(--color-body)" }}>{asset.status_msg}</p>}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-5">
                {asset.video_url ? (
                  <a href={asset.video_url} target="_blank" className="rounded-md px-3 py-2 text-center text-xs font-semibold" style={buttonStyle}>下载原视频</a>
                ) : (
                  <button disabled className="rounded-md px-3 py-2 text-xs font-semibold opacity-40" style={buttonStyle}>下载原视频</button>
                )}
                <button disabled={busy || !asset.video_path || asset.status === 0} onClick={() => runAction(asset.id, "extract-audio")} className="rounded-md px-3 py-2 text-xs font-semibold disabled:opacity-40" style={buttonStyle}>提取MP3</button>
                <button disabled={busy || asset.status === 0 || (!asset.audio_path && !asset.video_path)} onClick={() => runAction(asset.id, "enhance-vocal")} className="rounded-md px-3 py-2 text-xs font-semibold disabled:opacity-40" style={buttonStyle}>人声增强</button>
                <button disabled={busy || asset.status === 0 || (!asset.audio_path && !asset.vocal_path && !asset.video_path)} onClick={() => runAction(asset.id, "transcribe")} className="rounded-md px-3 py-2 text-xs font-semibold disabled:opacity-40" style={buttonStyle}>生成字幕</button>
                <button disabled={!asset.transcript_text} onClick={() => copyTranscript(asset.transcript_text)} className="rounded-md px-3 py-2 text-xs font-semibold disabled:opacity-40" style={{ background: "rgba(255,255,255,0.66)", border: "1px solid var(--color-glass-border)", color: "var(--color-heading)" }}>复制字幕</button>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {asset.audio_url && <a href={asset.audio_url} target="_blank" className="rounded-lg px-3 py-1.5 text-xs font-semibold" style={{ color: "var(--color-primary-dark)", background: "#E0F2FE" }}>下载MP3</a>}
                {asset.vocal_url && <a href={asset.vocal_url} target="_blank" className="rounded-lg px-3 py-1.5 text-xs font-semibold" style={{ color: "var(--color-primary-dark)", background: "#E0F2FE" }}>下载人声</a>}
                {asset.transcript_srt_url && <a href={asset.transcript_srt_url} target="_blank" className="rounded-lg px-3 py-1.5 text-xs font-semibold" style={{ color: "var(--color-primary-dark)", background: "#E0F2FE" }}>下载SRT</a>}
              </div>

              {asset.transcript_text && <textarea readOnly value={asset.transcript_text} rows={4} className="mt-3" style={{ ...inputStyle, resize: "vertical" }} />}

              <div className="mt-3 flex flex-wrap gap-2">
                <button disabled={busy || (!asset.audio_path && !asset.vocal_path)} onClick={() => cloneVoice(asset)} className="rounded-md px-3 py-2 text-xs font-semibold disabled:opacity-40" style={{ background: "rgba(255,255,255,0.66)", border: "1px solid var(--color-glass-border)", color: "var(--color-heading)" }}>送去声音克隆</button>
                <button disabled={busy || !asset.video_path} onClick={() => cloneAvatar(asset)} className="rounded-md px-3 py-2 text-xs font-semibold disabled:opacity-40" style={{ background: "rgba(255,255,255,0.66)", border: "1px solid var(--color-glass-border)", color: "var(--color-heading)" }}>送去数字人克隆</button>
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  )
}

