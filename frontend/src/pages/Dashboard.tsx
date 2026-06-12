import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { request, buildQuery } from "../api/client"
import type { PaginatedData, DigitalHumanAvatar, DigitalHumanVoice, ShortVideo } from "../api/types"
import GlassCard from "../components/GlassCard"
import StatCard from "../components/StatCard"
import StatusBadge from "../components/StatusBadge"

const VIDEO_STATUS_LABELS: Record<number, string> = { 0: "生成中", 1: "已生成", 2: "失败" }
const VIDEO_STATUS_COLORS: Record<number, { bg: string; text: string; dot: string }> = {
  0: { bg: "#E0F2FE", text: "#0284C7", dot: "#38BDF8" },
  1: { bg: "#E7FAF1", text: "#0F9F6E", dot: "#34D399" },
  2: { bg: "#FFF1F2", text: "#E11D48", dot: "#FB7185" },
}

export default function Dashboard() {
  const [avatarTotal, setAvatarTotal] = useState<number | null>(null)
  const [voiceTotal, setVoiceTotal] = useState<number | null>(null)
  const [videoTotal, setVideoTotal] = useState<number | null>(null)
  const [recentVideos, setRecentVideos] = useState<ShortVideo[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const [avatars, voices, videos] = await Promise.all([
          request<PaginatedData<DigitalHumanAvatar>>(`/digital-human-avatars/${buildQuery({ page: 1, page_size: 1 })}`),
          request<PaginatedData<DigitalHumanVoice>>(`/digital-human-voices/${buildQuery({ page: 1, page_size: 1 })}`),
          request<PaginatedData<ShortVideo>>(`/short-videos/${buildQuery({ page: 1, page_size: 5 })}`),
        ])
        setAvatarTotal(avatars.total)
        setVoiceTotal(voices.total)
        setVideoTotal(videos.total)
        setRecentVideos(videos.items)
      } catch (e: unknown) {
        setError((e as Error).message || "无法连接后端服务")
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [])

  return (
    <div className="space-y-8">
      <section className="page-hero">
        <div className="relative z-10 max-w-[620px]">
          <div className="hero-kicker">AI Creative Dashboard</div>
          <h1 className="section-title text-[2.35rem] leading-[1.05] md:text-[3rem]">
            更轻一点，更年轻一点，
            <br />
            也更像数字创作平台
          </h1>
          <p className="section-copy mt-4 max-w-[560px]">
            统一数字人、声音和短视频资产，让创作、管理与生成进度在一个更通透的浅蓝科技界面里完成。
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/create"
              className="primary-button rounded-md px-6 py-3 text-sm font-bold transition-transform hover:scale-[1.02]"
            >
              立即创建视频
            </Link>
            <Link
              to="/videos"
              className="secondary-button rounded-md px-6 py-3 text-sm font-semibold transition-transform hover:scale-[1.02]"
            >
              查看生成记录
            </Link>
          </div>
        </div>

        <div className="relative z-10 mt-10 grid max-w-[360px] grid-cols-2 gap-3 md:mt-8">
          <div className="rounded-md p-4" style={{
            background: "rgba(255,255,255,0.5)",
            border: "1px solid rgba(126, 209, 246, 0.2)",
            boxShadow: "0 14px 26px rgba(124, 193, 226, 0.14)",
          }}>
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: "var(--color-primary-dark)" }}>Pipeline</div>
            <div className="mt-3 text-2xl font-black tracking-[-0.05em]" style={{ color: "var(--color-heading)" }}>
              {loading ? "..." : videoTotal ?? 0}
            </div>
            <div className="mt-1 text-xs" style={{ color: "var(--color-body)" }}>视频任务总量</div>
          </div>
          <div className="rounded-md p-4" style={{
            background: "rgba(255,255,255,0.46)",
            border: "1px solid rgba(126, 209, 246, 0.2)",
            boxShadow: "0 14px 26px rgba(124, 193, 226, 0.14)",
          }}>
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: "var(--color-primary-dark)" }}>Assets</div>
            <div className="mt-3 text-2xl font-black tracking-[-0.05em]" style={{ color: "var(--color-heading)" }}>
              {loading ? "..." : (avatarTotal ?? 0) + (voiceTotal ?? 0)}
            </div>
            <div className="mt-1 text-xs" style={{ color: "var(--color-body)" }}>形象与声音资产</div>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-md border p-4 text-sm" style={{ background: "#FFF1F2", color: "#E11D48", borderColor: "#FBCFE8" }}>
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="数字人形象" value={loading ? "..." : avatarTotal ?? 0} icon="✦" accentColor="#2FA8F6" />
        <StatCard label="声音素材" value={loading ? "..." : voiceTotal ?? 0} icon="◉" accentColor="#4BC6F1" />
        <StatCard label="视频任务" value={loading ? "..." : videoTotal ?? 0} icon="▶" accentColor="#57D5F7" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <GlassCard>
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-black tracking-[-0.04em]" style={{ color: "var(--color-heading)" }}>快速开始</h2>
              <p className="mt-2 text-sm leading-6" style={{ color: "var(--color-body)" }}>
                从选择形象、声音到提交脚本，一站式完成数字人口播视频创作。
              </p>
            </div>
            <div className="hidden rounded-md px-4 py-3 md:block" style={{
              background: "rgba(255,255,255,0.52)",
              border: "1px solid rgba(126, 209, 246, 0.2)",
            }}>
              <div className="text-[11px] uppercase tracking-[0.2em]" style={{ color: "var(--color-primary-dark)" }}>Flow</div>
              <div className="mt-2 text-sm font-semibold" style={{ color: "var(--color-heading)" }}>Avatar → Voice → Script → Render</div>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {[
              ["1", "选择形象", "使用现有数字人形象或新建训练素材"],
              ["2", "选择声音", "挑选配音素材并匹配视频风格"],
              ["3", "提交脚本", "输入文案并生成最终数字人视频"],
            ].map(([step, title, copy]) => (
              <div
                key={step}
                className="rounded-md p-5"
                style={{
                  background: "rgba(255,255,255,0.5)",
                  border: "1px solid rgba(126, 209, 246, 0.18)",
                }}
              >
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-md text-sm font-black" style={{
                  background: "linear-gradient(135deg, rgba(70,191,255,0.2), rgba(151,236,255,0.4))",
                  color: "var(--color-primary-dark)",
                }}>
                  {step}
                </div>
                <div className="text-base font-bold" style={{ color: "var(--color-heading)" }}>{title}</div>
                <p className="mt-2 text-sm leading-6" style={{ color: "var(--color-body)" }}>{copy}</p>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black tracking-[-0.04em]" style={{ color: "var(--color-heading)" }}>创作入口</h2>
            <span className="rounded-md px-3 py-1 text-xs font-semibold" style={{
              background: "rgba(255,255,255,0.55)",
              color: "var(--color-primary-dark)",
              border: "1px solid rgba(126, 209, 246, 0.18)",
            }}>
              Recommended
            </span>
          </div>
          <p className="mt-3 text-sm leading-6" style={{ color: "var(--color-body)" }}>
            如果你已经准备好形象和声音，可以直接进入创作流程开始生成视频。
          </p>

          <Link
            to="/create"
            className="primary-button mt-6 inline-flex rounded-md px-6 py-3 text-sm font-bold transition-transform hover:scale-[1.02]"
          >
            新建视频任务
          </Link>

          <div className="mt-6 grid gap-3">
            {[
              ["形象资产", loading ? "..." : avatarTotal ?? 0],
              ["声音素材", loading ? "..." : voiceTotal ?? 0],
              ["视频总量", loading ? "..." : videoTotal ?? 0],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between rounded-md px-4 py-3" style={{
                background: "rgba(255,255,255,0.42)",
                border: "1px solid rgba(126, 209, 246, 0.16)",
              }}>
                <span className="text-sm font-medium" style={{ color: "var(--color-body)" }}>{label}</span>
                <span className="text-lg font-black tracking-[-0.04em]" style={{ color: "var(--color-heading)" }}>{value}</span>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      <GlassCard>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-black tracking-[-0.04em]" style={{ color: "var(--color-heading)" }}>最近生成</h2>
            <p className="mt-1 text-sm" style={{ color: "var(--color-body)" }}>跟踪最新的视频生成进度和结果。</p>
          </div>
          <Link to="/videos" className="text-sm font-semibold hover:underline" style={{ color: "var(--color-primary-dark)" }}>
            查看全部
          </Link>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm" style={{ color: "var(--color-body)" }}>加载中...</p>
        ) : recentVideos.length === 0 ? (
          <p className="py-8 text-center text-sm" style={{ color: "var(--color-body)" }}>
            暂无视频，先去创建一个新的数字人视频任务吧。
          </p>
        ) : (
          <div className="space-y-3">
            {recentVideos.map((video) => (
              <div
                key={video.id}
                className="flex flex-col gap-4 rounded-md p-4 md:flex-row md:items-center md:justify-between"
                style={{
                  background: "rgba(255,255,255,0.48)",
                  border: "1px solid rgba(126, 209, 246, 0.16)",
                }}
              >
                <div className="flex min-w-0 items-center gap-4">
                  <div
                    className="h-14 w-24 flex-shrink-0 rounded-md bg-cover bg-center"
                    style={{
                      backgroundImage: video.video_cover ? `url("${video.video_cover}")` : "none",
                      backgroundColor: video.video_cover ? undefined : "rgba(179, 222, 247, 0.45)",
                    }}
                  />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold" style={{ color: "var(--color-heading)" }}>{video.title}</div>
                    <div className="mt-1 text-xs" style={{ color: "var(--color-muted)" }}>
                      {new Date(video.created_at).toLocaleString("zh-CN")}
                    </div>
                  </div>
                </div>
                <StatusBadge status={video.status} labels={VIDEO_STATUS_LABELS} colors={VIDEO_STATUS_COLORS} />
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  )
}

