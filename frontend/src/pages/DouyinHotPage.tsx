import { useCallback, useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"

import { fetchDouyinRecommendedKeywords, searchDouyinVideos } from "../api/douyinHot"
import { request } from "../api/client"
import type { DouyinHotVideo, DouyinHotWord, MediaAsset } from "../api/types"
import GlassCard from "../components/GlassCard"

function formatNumber(value: number | null | undefined) {
  if (!value) return "-"
  if (value >= 10000) return `${(value / 10000).toFixed(value >= 100000 ? 0 : 1)}万`
  return String(value)
}

function metricScore(video: DouyinHotVideo): number {
  return (video.hot_value ?? 0) + (video.like_count ?? 0) + (video.comment_count ?? 0) * 8 + (video.share_count ?? 0) * 12
}

export default function DouyinHotPage() {
  const navigate = useNavigate()
  const [recommendedWords, setRecommendedWords] = useState<DouyinHotWord[]>([])
  const [keyword, setKeyword] = useState("")
  const [selectedKeyword, setSelectedKeyword] = useState("")
  const [videos, setVideos] = useState<DouyinHotVideo[]>([])
  const [loadingKeywords, setLoadingKeywords] = useState(true)
  const [loadingVideos, setLoadingVideos] = useState(false)
  const [busyVideoUrl, setBusyVideoUrl] = useState<string | null>(null)
  const [previewVideo, setPreviewVideo] = useState<DouyinHotVideo | null>(null)
  const [previewError, setPreviewError] = useState<string | null>(null)
  const [openingLoginWindow, setOpeningLoginWindow] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const searchVideos = useCallback(async (nextKeyword: string) => {
    const cleanKeyword = nextKeyword.trim()
    if (!cleanKeyword) return
    setLoadingVideos(true)
    setError(null)
    setSelectedKeyword(cleanKeyword)
    setKeyword(cleanKeyword)
    try {
      const data = await searchDouyinVideos(cleanKeyword)
      setVideos(data)
    } catch (e) {
      setVideos([])
      setError((e as Error).message || "热门视频加载失败")
    } finally {
      setLoadingVideos(false)
    }
  }, [])

  useEffect(() => {
    async function load() {
      setLoadingKeywords(true)
      setError(null)
      try {
        const data = await fetchDouyinRecommendedKeywords()
        setRecommendedWords(data)
        const firstKeyword = data[0]?.keyword || ""
        if (firstKeyword) {
          setKeyword(firstKeyword)
        }
      } catch (e) {
        setError((e as Error).message || "推荐关键词加载失败")
      } finally {
        setLoadingKeywords(false)
      }
    }
    load()
  }, [])

  const importToWorkbench = useCallback(async (video: DouyinHotVideo) => {
    setBusyVideoUrl(video.video_url)
    setError(null)
    try {
      await request<MediaAsset>("/media-assets/import-link", {
        method: "POST",
        body: JSON.stringify({
          url: video.share_url || video.video_url,
          name: video.title || `${selectedKeyword || "抖音热点"} 素材`,
        }),
      })
      navigate("/media-assets")
    } catch (e) {
      setError((e as Error).message || "导入素材工作台失败")
    } finally {
      setBusyVideoUrl(null)
    }
  }, [navigate, selectedKeyword])

  const bestVideo = [...videos].sort((a, b) => metricScore(b) - metricScore(a))[0]
  const words = recommendedWords
  const topHeat = Math.max(1, words[0]?.hot_value || 1)

  const previewUrl = previewVideo
    ? `/api/douyin-hot/preview-stream?url=${encodeURIComponent(previewVideo.share_url || previewVideo.video_url)}`
    : ""

  const openLoginWindow = useCallback(async () => {
    setOpeningLoginWindow(true)
    setPreviewError(null)
    try {
      const data = await request<{ status: string; message: string }>("/douyin-hot/open-login-window", {
        method: "POST",
      })
      setPreviewError(data.message || "抖音验证窗口已打开，请完成验证后重试预览。")
    } catch (e) {
      setPreviewError((e as Error).message || "打开抖音验证窗口失败")
    } finally {
      setOpeningLoginWindow(false)
    }
  }, [])

  const renderWordButton = (word: DouyinHotWord, compact = false) => {
    const active = word.keyword === selectedKeyword
    const heatWidth = `${Math.min(100, Math.max(10, ((word.hot_value ?? 0) / topHeat) * 100))}%`
    return (
      <button
        key={word.keyword}
        onClick={() => searchVideos(word.keyword)}
        className={compact ? "rounded-md px-3 py-1.5 text-xs font-bold transition-all" : "w-full rounded-md px-3 py-3 text-left transition-all"}
        style={{
          background: active ? "rgba(220, 244, 255, 0.92)" : "rgba(255,255,255,0.5)",
          border: active ? "1px solid rgba(2,132,199,0.28)" : "1px solid var(--color-glass-border)",
          color: active ? "var(--color-primary-dark)" : "var(--color-heading)",
          boxShadow: active ? "0 12px 24px rgba(70,191,255,0.14)" : "none",
        }}
      >
        {compact ? (
          <span>#{word.keyword}</span>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3">
              <span className="min-w-0 truncate text-sm font-black">#{word.keyword}</span>
              <span className="rounded-md px-2 py-1 text-[11px] font-black" style={{ background: "rgba(255,255,255,0.7)", color: "var(--color-muted)" }}>
                {word.rank || "-"}
              </span>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-md" style={{ background: "rgba(126, 209, 246, 0.16)" }}>
              <div className="h-full rounded-md" style={{ width: heatWidth, background: "linear-gradient(90deg, #46BFFF, #22C55E)" }} />
            </div>
            <div className="mt-2 text-xs" style={{ color: "var(--color-body)" }}>热度 {formatNumber(word.hot_value)}</div>
          </>
        )}
      </button>
    )
  }

  return (
    <div className="space-y-6">
      <section
        className="relative overflow-hidden rounded-md border px-6 py-6 md:px-8"
        style={{
          background: "linear-gradient(135deg, rgba(255,255,255,0.9), rgba(220,244,255,0.74) 58%, rgba(225,255,247,0.72))",
          borderColor: "rgba(126, 209, 246, 0.26)",
          boxShadow: "0 26px 54px rgba(93, 173, 215, 0.18), inset 0 1px 0 rgba(255,255,255,0.7)",
        }}
      >
        <div
          className="pointer-events-none absolute right-6 top-5 hidden h-40 w-40 rounded-md md:block"
          style={{
            background: "conic-gradient(from 210deg, rgba(70,191,255,0.1), rgba(34,197,94,0.38), rgba(70,191,255,0.5), rgba(70,191,255,0.1))",
            maskImage: "radial-gradient(circle, transparent 46%, #000 47%)",
          }}
        />
        <div className="relative grid gap-5 xl:grid-cols-[1fr_360px]">
          <div>
            <div className="mb-4 inline-flex items-center rounded-md px-3 py-1.5 text-[11px] font-black uppercase" style={{ background: "rgba(255,255,255,0.66)", color: "var(--color-primary-dark)", letterSpacing: "0.12em" }}>
              Douyin Signal Board
            </div>
            <h1 className="max-w-3xl text-[30px] font-black leading-tight md:text-[38px]" style={{ color: "var(--color-heading)" }}>
              抖音热点选题雷达
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-7" style={{ color: "var(--color-body)" }}>
              先用推荐关键词或自定义关键词发起浏览器搜索，挑出可复刻的视频结构，把参考链接送进素材工作台继续拆解。
            </p>
            <div className="mt-5 flex flex-col gap-3 md:flex-row">
              <input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") searchVideos(keyword)
                }}
                placeholder="输入话题，例如：AI数字人、探店、美妆"
                className="tech-input min-h-12 flex-1"
              />
              <button onClick={() => searchVideos(keyword)} disabled={loadingVideos || !keyword.trim()} className="primary-button min-h-12 rounded-md px-6 text-sm font-black disabled:opacity-50">
                {loadingVideos ? "扫描中" : "扫描视频"}
              </button>
              <Link
                to={`/publish-assistant?hot_words=${encodeURIComponent(selectedKeyword || keyword)}`}
                className="secondary-button flex min-h-12 items-center justify-center rounded-md px-6 text-sm font-black"
              >
                去发布助手
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 xl:grid-cols-1">
            {[
              ["当前话题", selectedKeyword ? `#${selectedKeyword}` : "待选择"],
              ["候选视频", String(videos.length)],
              ["最高互动", formatNumber(bestVideo ? metricScore(bestVideo) : undefined)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-md border p-4" style={{ background: "rgba(255,255,255,0.62)", borderColor: "var(--color-glass-border)" }}>
                <div className="text-xs" style={{ color: "var(--color-muted)" }}>{label}</div>
                <div className="mt-1 truncate text-lg font-black" style={{ color: "var(--color-heading)" }}>{value}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-md border p-4 text-sm" style={{ background: "#FEF2F2", color: "#DC2626", borderColor: "#FECACA" }}>
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[330px_1fr]">
        <GlassCard className="xl:sticky xl:top-0 xl:self-start">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-black" style={{ color: "var(--color-heading)" }}>推荐关键词</h2>
              <p className="mt-1 text-xs" style={{ color: "var(--color-muted)" }}>不再依赖官方 API；点击后会走浏览器搜索入口。</p>
            </div>
            {loadingKeywords && <span className="text-xs" style={{ color: "var(--color-muted)" }}>加载中</span>}
          </div>
          <div className="space-y-2">{words.slice(0, 18).map((word) => renderWordButton(word))}</div>

          <div className="mt-5 border-t pt-4" style={{ borderColor: "var(--color-glass-border)" }}>
            <h3 className="mb-3 text-sm font-black" style={{ color: "var(--color-heading)" }}>使用说明</h3>
            <p className="text-xs leading-6" style={{ color: "var(--color-body)" }}>
              当前已经切到方案 2 的接口。下一步接入 Playwright 后，这里会返回真实抖音搜索视频；接入前搜索会提示需要先连接浏览器登录态。
            </p>
          </div>
        </GlassCard>

        <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
          {loadingVideos ? (
            <GlassCard className="2xl:col-span-2">
              <p className="py-12 text-center text-sm" style={{ color: "var(--color-body)" }}>正在扫描热门视频...</p>
            </GlassCard>
          ) : videos.length === 0 ? (
            <GlassCard className="2xl:col-span-2">
              <p className="py-12 text-center text-sm" style={{ color: "var(--color-body)" }}>暂无视频结果。选择左侧话题，或输入关键词后扫描。</p>
            </GlassCard>
          ) : (
            videos.map((video, index) => (
              <GlassCard key={`${video.video_url}-${index}`} className="overflow-hidden p-0">
                <div className="grid min-h-[245px] grid-cols-[132px_1fr]">
                  <div
                    className="relative bg-cover bg-center"
                    style={{
                      backgroundImage: video.cover_url
                        ? `linear-gradient(180deg, rgba(13,64,91,0.1), rgba(13,64,91,0.52)), url("${video.cover_url}")`
                        : "linear-gradient(145deg, #CFF3FF, #F0FFF8)",
                    }}
                  >
                    <div className="absolute left-3 top-3 rounded-md px-2 py-1 text-[11px] font-black text-white" style={{ background: "rgba(35,82,111,0.64)" }}>
                      TOP {video.rank || index + 1}
                    </div>
                    <div className="absolute bottom-3 left-3 right-3 rounded-md px-2 py-2 text-center text-xs font-black text-white" style={{ background: "rgba(35,82,111,0.72)" }}>
                      热度 {formatNumber(video.hot_value)}
                    </div>
                  </div>

                  <div className="flex min-w-0 flex-col p-5">
                    <div className="mb-3 flex items-center gap-2">
                      <span className="rounded-md px-2.5 py-1 text-[11px] font-black" style={{ background: "#E0F2FE", color: "var(--color-primary-dark)" }}>
                        #{video.topic_keyword || video.keyword || selectedKeyword}
                      </span>
                      <span className="truncate text-xs" style={{ color: "var(--color-muted)" }}>{video.author_name || "未知作者"}</span>
                    </div>
                    <h3 className="line-clamp-2 text-base font-black leading-6" style={{ color: "var(--color-heading)" }}>{video.title}</h3>

                    <div className="mt-4 grid grid-cols-3 gap-2">
                      {[
                        ["点赞", video.like_count],
                        ["评论", video.comment_count],
                        ["分享", video.share_count],
                      ].map(([label, value]) => (
                        <div key={label as string} className="rounded-md border px-2 py-2 text-center" style={{ background: "rgba(255,255,255,0.5)", borderColor: "var(--color-glass-border)" }}>
                          <div className="text-[11px]" style={{ color: "var(--color-muted)" }}>{label}</div>
                          <div className="mt-1 text-sm font-black" style={{ color: "var(--color-heading)" }}>{formatNumber(value as number | null)}</div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-auto flex flex-wrap gap-2 pt-4">
                      <button onClick={() => { setPreviewError(null); setPreviewVideo(video) }} className="secondary-button rounded-md px-4 py-2 text-sm font-bold">
                        站内预览
                      </button>
                      <a href={video.share_url || video.video_url} target="_blank" rel="noreferrer" className="secondary-button rounded-md px-4 py-2 text-sm font-bold">
                        查看视频
                      </a>
                      <button onClick={() => importToWorkbench(video)} disabled={busyVideoUrl === video.video_url} className="primary-button rounded-md px-4 py-2 text-sm font-bold disabled:opacity-50">
                        {busyVideoUrl === video.video_url ? "导入中" : "导入工作台"}
                      </button>
                    </div>
                  </div>
                </div>
              </GlassCard>
            ))
          )}
        </div>
      </div>

      {previewVideo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6"
          style={{ background: "rgba(9, 24, 36, 0.72)", backdropFilter: "blur(10px)" }}
          onClick={() => setPreviewVideo(null)}
        >
          <div
            className="w-full max-w-[920px] overflow-hidden rounded-md border"
            style={{ background: "rgba(255,255,255,0.96)", borderColor: "var(--color-glass-border)", boxShadow: "0 30px 80px rgba(0,0,0,0.28)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b px-5 py-4" style={{ borderColor: "var(--color-glass-border)" }}>
              <div className="min-w-0">
                <h3 className="line-clamp-2 text-base font-black" style={{ color: "var(--color-heading)" }}>{previewVideo.title}</h3>
                <p className="mt-1 text-xs" style={{ color: "var(--color-muted)" }}>
                  {previewVideo.author_name || "未知作者"} · 点赞 {formatNumber(previewVideo.like_count)}
                </p>
              </div>
              <button
                onClick={() => setPreviewVideo(null)}
                className="rounded-md px-3 py-2 text-sm font-bold"
                style={{ background: "rgba(15,23,42,0.08)", color: "var(--color-heading)" }}
              >
                关闭
              </button>
            </div>
            <div className="bg-black">
              <video
                key={previewVideo.video_url}
                controls
                autoPlay
                playsInline
                className="max-h-[72vh] w-full"
                src={previewUrl}
                onError={async () => {
                  try {
                    const res = await fetch(previewUrl)
                    const json = await res.json()
                    if (json.code === 4601) {
                      setPreviewError("抖音登录态失效，请先在抖音窗口完成扫码或短信验证，然后重试预览。")
                    } else if (json.code === 4602) {
                      setPreviewError("抖音浏览器会话正在使用中，请关闭验证窗口后重试预览。")
                    } else if (json.code === 4603) {
                      setPreviewError("没有抓到完整音视频流，可能需要人工验证，或该视频暂时不可预览。")
                    } else if (json.code === 4605) {
                      setPreviewError("抖音要求人工验证，请完成验证码/扫码验证后重试。")
                    } else {
                      setPreviewError(json.message || "站内预览加载失败，请稍后重试或打开原视频。")
                    }
                  } catch {
                    setPreviewError("站内预览加载失败，可能需要先完成抖音验证，或点击查看原视频。")
                  }
                }}
              />
            </div>
            {previewError && (
              <div className="mx-5 mt-4 rounded-md border p-3 text-sm" style={{ background: "#FEF2F2", color: "#DC2626", borderColor: "#FECACA" }}>
                <p>{previewError}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    onClick={openLoginWindow}
                    disabled={openingLoginWindow}
                    className="rounded-md px-3 py-2 text-xs font-bold disabled:opacity-50"
                    style={{ background: "#DC2626", color: "#fff" }}
                  >
                    {openingLoginWindow ? "打开中..." : "打开验证窗口"}
                  </button>
                  <button
                    onClick={() => {
                      if (!previewVideo) return
                      const current = previewVideo
                      setPreviewError(null)
                      setPreviewVideo(null)
                      window.setTimeout(() => setPreviewVideo(current), 80)
                    }}
                    className="rounded-md px-3 py-2 text-xs font-bold"
                    style={{ background: "rgba(255,255,255,0.8)", color: "#991B1B", border: "1px solid #FECACA" }}
                  >
                    我已验证，重试预览
                  </button>
                </div>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <p className="text-xs" style={{ color: "var(--color-body)" }}>
                预览为临时流式播放，不会保存到本地素材库；点击导入工作台后才会进入下载处理流程。
              </p>
              <div className="flex gap-2">
                <a href={previewVideo.share_url || previewVideo.video_url} target="_blank" rel="noreferrer" className="secondary-button rounded-md px-4 py-2 text-sm font-bold">
                  打开原视频
                </a>
                <button onClick={() => importToWorkbench(previewVideo)} disabled={busyVideoUrl === previewVideo.video_url} className="primary-button rounded-md px-4 py-2 text-sm font-bold disabled:opacity-50">
                  {busyVideoUrl === previewVideo.video_url ? "导入中" : "导入工作台"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

