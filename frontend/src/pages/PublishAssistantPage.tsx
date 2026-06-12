import { useCallback, useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"

import { buildQuery, request } from "../api/client"
import { generatePublishPackage, generatePublishPackageFromVideo } from "../api/publishAssistant"
import type { PaginatedData, PublishPackage, ShortVideo } from "../api/types"
import GlassCard from "../components/GlassCard"

const PLATFORMS = [
  { value: "douyin", label: "抖音", url: "https://creator.douyin.com/" },
  { value: "kuaishou", label: "快手", url: "https://cp.kuaishou.com/" },
  { value: "shipinhao", label: "视频号", url: "https://channels.weixin.qq.com/" },
  { value: "xiaohongshu", label: "小红书", url: "https://creator.xiaohongshu.com/" },
]

type SourceMode = "manual" | "video"

export default function PublishAssistantPage() {
  const [searchParams] = useSearchParams()
  const [sourceMode, setSourceMode] = useState<SourceMode>("manual")
  const [platform, setPlatform] = useState("douyin")
  const [title, setTitle] = useState("")
  const [scriptContent, setScriptContent] = useState("")
  const [hotWordsText, setHotWordsText] = useState(searchParams.get("hot_words") || "")
  const [preferredTheme, setPreferredTheme] = useState(searchParams.get("preferred_theme") || "")
  const [videos, setVideos] = useState<ShortVideo[]>([])
  const [selectedVideoId, setSelectedVideoId] = useState<number | "">("")
  const [result, setResult] = useState<PublishPackage | null>(null)
  const [loadingVideos, setLoadingVideos] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadVideos() {
      setLoadingVideos(true)
      try {
        const data = await request<PaginatedData<ShortVideo>>(
          `/short-videos/${buildQuery({ page: 1, page_size: 50, status: 1 })}`,
        )
        setVideos(data.items)
      } catch (e) {
        setError((e as Error).message || "已生成视频加载失败")
      } finally {
        setLoadingVideos(false)
      }
    }

    loadVideos()
  }, [])

  const hotWords = hotWordsText
    .split(/[,，\n]/)
    .map((item) => item.trim().replace(/^#/, ""))
    .filter(Boolean)

  const selectedPlatform = PLATFORMS.find((item) => item.value === platform) || PLATFORMS[0]

  const inputStyle: React.CSSProperties = {
    padding: "13px 15px",
    borderRadius: "6px",
    border: "1px solid var(--color-glass-border)",
    background: "var(--color-input-bg)",
    color: "var(--color-heading)",
    fontSize: "14px",
    outline: "none",
    width: "100%",
  }

  const submit = useCallback(async () => {
    setSubmitting(true)
    setCopied(false)
    setError(null)
    try {
      const payload = { platform, hot_words: hotWords, preferred_theme: preferredTheme || undefined }
      const data =
        sourceMode === "video"
          ? await generatePublishPackageFromVideo(Number(selectedVideoId), payload)
          : await generatePublishPackage({
              ...payload,
              title: title.trim() || undefined,
              script_content: scriptContent.trim() || undefined,
            })
      setResult(data)
    } catch (e) {
      setError((e as Error).message || "发布包生成失败")
    } finally {
      setSubmitting(false)
    }
  }, [hotWords, platform, preferredTheme, scriptContent, selectedVideoId, sourceMode, title])

  const copyPublishText = useCallback(async () => {
    if (!result?.publish_text) return
    await navigator.clipboard.writeText(result.publish_text)
    setCopied(true)
  }, [result])

  return (
    <div className="mx-auto w-full max-w-[1760px]">
      <div className="mb-8">
        <h1 className="text-[34px] font-black leading-tight" style={{ color: "var(--color-heading)" }}>发布助手</h1>
        <p className="mt-2 text-base" style={{ color: "var(--color-body)" }}>
          选择视频或手动输入脚本，结合热点词生成标题、文案、话题标签和发布前检查清单。
        </p>
      </div>

      {error && (
        <div className="mb-5 rounded-md border p-4 text-sm" style={{ background: "#FEF2F2", color: "#DC2626", borderColor: "#FECACA" }}>
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 2xl:grid-cols-[520px_1fr]">
        <GlassCard className="p-8">
          <div className="mb-6">
            <h2 className="text-xl font-black" style={{ color: "var(--color-heading)" }}>生成设置</h2>
            <p className="mt-1 text-sm" style={{ color: "var(--color-body)" }}>第一版只生成发布包，由用户确认后复制或打开平台发布页。</p>
          </div>

          <div className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-bold" style={{ color: "var(--color-heading)" }}>发布平台</label>
              <div className="grid grid-cols-2 gap-3">
                {PLATFORMS.map((item) => (
                  <button
                    key={item.value}
                    onClick={() => setPlatform(item.value)}
                    className="rounded-md border px-4 py-3 text-sm font-bold"
                    style={{
                      background: platform === item.value ? "rgba(70,191,255,0.14)" : "rgba(255,255,255,0.55)",
                      borderColor: platform === item.value ? "rgba(31,143,221,0.42)" : "var(--color-glass-border)",
                      color: platform === item.value ? "var(--color-primary-dark)" : "var(--color-body)",
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold" style={{ color: "var(--color-heading)" }}>输入来源</label>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setSourceMode("manual")} className="rounded-md border px-4 py-3 text-sm font-bold" style={{ background: sourceMode === "manual" ? "rgba(70,191,255,0.14)" : "rgba(255,255,255,0.55)", borderColor: "var(--color-glass-border)", color: "var(--color-heading)" }}>
                  手动标题/脚本
                </button>
                <button onClick={() => setSourceMode("video")} className="rounded-md border px-4 py-3 text-sm font-bold" style={{ background: sourceMode === "video" ? "rgba(70,191,255,0.14)" : "rgba(255,255,255,0.55)", borderColor: "var(--color-glass-border)", color: "var(--color-heading)" }}>
                  已有视频
                </button>
              </div>
            </div>

            {sourceMode === "video" ? (
              <div>
                <label className="mb-2 block text-sm font-bold" style={{ color: "var(--color-heading)" }}>选择已生成视频</label>
                <select value={selectedVideoId} onChange={(e) => setSelectedVideoId(e.target.value ? Number(e.target.value) : "")} style={inputStyle}>
                  <option value="">{loadingVideos ? "加载视频中..." : "请选择一个视频"}</option>
                  {videos.map((video) => (
                    <option key={video.id} value={video.id}>{video.title}</option>
                  ))}
                </select>
              </div>
            ) : (
              <>
                <div>
                  <label className="mb-2 block text-sm font-bold" style={{ color: "var(--color-heading)" }}>标题</label>
                  <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="例如：AI数字人获客案例" style={inputStyle} />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-bold" style={{ color: "var(--color-heading)" }}>脚本内容</label>
                  <textarea value={scriptContent} onChange={(e) => setScriptContent(e.target.value)} rows={6} placeholder="输入视频脚本或核心卖点..." style={{ ...inputStyle, resize: "vertical" }} />
                </div>
              </>
            )}

            <div>
              <label className="mb-2 block text-sm font-bold" style={{ color: "var(--color-heading)" }}>热点词</label>
              <textarea value={hotWordsText} onChange={(e) => setHotWordsText(e.target.value)} rows={3} placeholder="AI数字人, 短视频获客" style={{ ...inputStyle, resize: "vertical" }} />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold" style={{ color: "var(--color-heading)" }}>偏好主题</label>
              <input value={preferredTheme} onChange={(e) => setPreferredTheme(e.target.value)} placeholder="例如：AI营销获客" style={inputStyle} />
            </div>

            <button
              onClick={submit}
              disabled={submitting || (sourceMode === "video" && !selectedVideoId)}
              className="primary-button min-h-12 w-full rounded-md px-6 text-base font-black disabled:opacity-50"
            >
              {submitting ? "生成中" : "生成发布包"}
            </button>
          </div>
        </GlassCard>

        <GlassCard className="p-8">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-black" style={{ color: "var(--color-heading)" }}>发布包预览</h2>
              <p className="mt-1 text-sm" style={{ color: "var(--color-body)" }}>生成后可复制最终发布文案，或打开平台发布页。</p>
            </div>
            <button onClick={() => window.open(selectedPlatform.url, "_blank", "noopener,noreferrer")} className="secondary-button rounded-md px-4 py-3 text-sm font-bold">
              打开{selectedPlatform.label}
            </button>
          </div>

          {!result ? (
            <div className="flex min-h-[520px] items-center justify-center border border-dashed p-8 text-center" style={{ borderColor: "var(--color-glass-border)", color: "var(--color-body)" }}>
              还没有发布包。先在左侧选择来源并点击生成。
            </div>
          ) : (
            <div className="space-y-5">
              <section>
                <h3 className="mb-2 text-sm font-black" style={{ color: "var(--color-heading)" }}>标题候选</h3>
                <div className="grid gap-2">
                  {result.title_options.map((item) => (
                    <div key={item} className="border px-4 py-3 text-sm" style={{ borderColor: "var(--color-glass-border)", background: "rgba(255,255,255,0.5)", color: "var(--color-heading)" }}>{item}</div>
                  ))}
                </div>
              </section>

              <section>
                <h3 className="mb-2 text-sm font-black" style={{ color: "var(--color-heading)" }}>文案候选</h3>
                <div className="grid gap-2">
                  {result.copy_options.map((item) => (
                    <div key={item} className="border px-4 py-3 text-sm leading-6" style={{ borderColor: "var(--color-glass-border)", background: "rgba(255,255,255,0.5)", color: "var(--color-body)" }}>{item}</div>
                  ))}
                </div>
              </section>

              <section>
                <h3 className="mb-2 text-sm font-black" style={{ color: "var(--color-heading)" }}>话题标签</h3>
                <div className="flex flex-wrap gap-2">
                  {result.topic_tags.map((tag) => (
                    <span key={tag} className="border px-3 py-2 text-sm font-bold" style={{ borderColor: "var(--color-glass-border)", background: "#E0F2FE", color: "var(--color-primary-dark)" }}>{tag}</span>
                  ))}
                </div>
              </section>

              <section>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <h3 className="text-sm font-black" style={{ color: "var(--color-heading)" }}>最终发布文案</h3>
                  <button onClick={copyPublishText} className="primary-button rounded-md px-4 py-2 text-sm font-bold">
                    {copied ? "已复制" : "复制发布文案"}
                  </button>
                </div>
                <textarea readOnly value={result.publish_text} rows={8} style={{ ...inputStyle, resize: "vertical" }} />
              </section>

              <section>
                <h3 className="mb-2 text-sm font-black" style={{ color: "var(--color-heading)" }}>发布前检查清单</h3>
                <div className="grid gap-2">
                  {result.checklist.map((item) => (
                    <div key={item} className="border px-4 py-3 text-sm" style={{ borderColor: "var(--color-glass-border)", background: "rgba(255,255,255,0.5)", color: "var(--color-body)" }}>□ {item}</div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  )
}
