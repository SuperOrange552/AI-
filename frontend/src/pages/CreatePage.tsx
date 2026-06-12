import { useCallback, useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"

import { buildQuery, request } from "../api/client"
import type {
  DigitalHumanAvatar,
  DigitalHumanVoice,
  Font,
  PaginatedData,
  VideoCreatePayload,
} from "../api/types"
import GlassCard from "../components/GlassCard"
import { useVideos } from "../contexts/VideoContext"

const STEPS = ["选择形象", "选择声音", "输入文案", "字幕设置", "视频参数"]
const LAYOUTS = [
  { value: 1, label: "横屏 16:9" },
  { value: 2, label: "竖屏 9:16" },
]
const RESOLUTIONS = [
  { value: 1, label: "480p" },
  { value: 2, label: "720p" },
  { value: 3, label: "1080p" },
  { value: 4, label: "2K" },
  { value: 5, label: "4K" },
]
const FRAME_RATES = [
  { value: 25, label: "25 fps" },
  { value: 30, label: "30 fps" },
  { value: 50, label: "50 fps" },
  { value: 60, label: "60 fps" },
]
const FORMATS = [
  { value: 1, label: "MP4" },
  { value: 2, label: "MOV" },
]

export default function CreatePage() {
  const navigate = useNavigate()
  const { createVideo } = useVideos()

  const [selectedAvatar, setSelectedAvatar] = useState<DigitalHumanAvatar | null>(null)
  const [selectedVoice, setSelectedVoice] = useState<DigitalHumanVoice | null>(null)
  const [scriptContent, setScriptContent] = useState("")
  const [videoTitle, setVideoTitle] = useState("")
  const [videoLayout, setVideoLayout] = useState(2)
  const [resolution, setResolution] = useState(3)
  const [frameRate, setFrameRate] = useState(25)
  const [duration, setDuration] = useState(30)
  const [exportFormat, setExportFormat] = useState(1)
  const [generationCount, setGenerationCount] = useState(1)
  const [subtitleSwitch, setSubtitleSwitch] = useState(0)
  const [fontId, setFontId] = useState<number | undefined>(undefined)
  const [fontSize, setFontSize] = useState(16)
  const [fontColor, setFontColor] = useState("#FFFFFF")
  const [fontPosition, setFontPosition] = useState("0,0,0")

  const [avatars, setAvatars] = useState<DigitalHumanAvatar[]>([])
  const [voices, setVoices] = useState<DigitalHumanVoice[]>([])
  const [fonts, setFonts] = useState<Font[]>([])
  const [loadingData, setLoadingData] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const [a, v, f] = await Promise.all([
          request<PaginatedData<DigitalHumanAvatar>>(
            `/digital-human-avatars/${buildQuery({ page: 1, page_size: 100, status: 1 })}`
          ),
          request<PaginatedData<DigitalHumanVoice>>(
            `/digital-human-voices/${buildQuery({ page: 1, page_size: 100, status: 1 })}`
          ),
          request<PaginatedData<Font>>(`/font/${buildQuery({ page: 1, page_size: 100 })}`),
        ])
        setAvatars(a.items)
        setVoices(v.items)
        setFonts(f.items)
      } catch (e: unknown) {
        setError((e as Error).message || "加载资源失败")
      } finally {
        setLoadingData(false)
      }
    }

    load()
  }, [])

  const handleSubmit = useCallback(async () => {
    if (!selectedAvatar) {
      setError("请先选择数字人形象")
      return
    }
    if (!selectedVoice) {
      setError("请先选择配音声音")
      return
    }
    if (!scriptContent.trim()) {
      setError("请输入视频文案")
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      const payload: VideoCreatePayload = {
        video_title: videoTitle || "未命名视频",
        script_content: scriptContent,
        video_layout: videoLayout,
        resolution,
        video_frame_rate: frameRate,
        video_duration: duration || undefined,
        export_format: exportFormat,
        generation_count: generationCount,
        digital_human_avatars_id: selectedAvatar.id,
        digital_human_avatars_type: 1,
        voice_id: selectedVoice.id,
        voice_material_type: selectedVoice.type ?? 1,
        voice_voice_id: selectedVoice.voice_id ?? undefined,
        subtitle_switch: subtitleSwitch,
        font_id: subtitleSwitch ? fontId : undefined,
        font_size: subtitleSwitch ? fontSize : undefined,
        font_color: subtitleSwitch ? fontColor : undefined,
        font_position: subtitleSwitch ? fontPosition : undefined,
      }
      await createVideo(payload)
      navigate("/videos")
    } catch (e: unknown) {
      setError((e as Error).message || "创建失败")
    } finally {
      setSubmitting(false)
    }
  }, [
    createVideo,
    duration,
    exportFormat,
    fontColor,
    fontId,
    fontPosition,
    fontSize,
    frameRate,
    generationCount,
    navigate,
    resolution,
    scriptContent,
    selectedAvatar,
    selectedVoice,
    subtitleSwitch,
    videoLayout,
    videoTitle,
  ])

  const chipStyle = (selected: boolean): React.CSSProperties => ({
    padding: "10px 16px",
    borderRadius: "10px",
    border: selected ? "2px solid var(--color-primary)" : "1px solid var(--color-glass-border)",
    background: selected ? "rgba(2,132,199,0.08)" : "var(--color-glass-bg)",
    cursor: "pointer",
    transition: "all 0.2s",
    fontSize: "13px",
    fontWeight: selected ? 600 : 400,
    color: selected ? "var(--color-primary)" : "var(--color-body)",
  })

  const inputStyle: React.CSSProperties = {
    padding: "8px 12px",
    borderRadius: "12px",
    border: "1px solid var(--color-glass-border)",
    background: "var(--color-input-bg)",
    color: "var(--color-heading)",
    fontSize: "13px",
    outline: "none",
  }

  if (loadingData) {
    return <p className="py-12 text-center text-sm" style={{ color: "var(--color-body)" }}>加载资源中...</p>
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-black" style={{ color: "var(--color-heading)" }}>视频创作</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--color-body)" }}>
          选择形象与声音，输入文案，一键生成数字人短视频
        </p>
      </div>

      <div className="mb-8 flex gap-6 overflow-x-auto border-b pb-4" style={{ borderColor: "var(--color-glass-border)" }}>
        {STEPS.map((step, index) => (
          <span key={step} className="flex-shrink-0 text-sm" style={{ color: "var(--color-body)" }}>
            <span style={{ color: "var(--color-primary)", fontWeight: 700 }}>{index + 1}.</span> {step}
          </span>
        ))}
      </div>

      {error && (
        <div className="mb-4 rounded-xl border p-4 text-sm" style={{ background: "#FEF2F2", color: "#DC2626", borderColor: "#FECACA" }}>
          {error}
        </div>
      )}

      <div className="flex flex-col gap-6">
        <GlassCard>
          <h2 className="mb-3 text-base font-bold" style={{ color: "var(--color-heading)" }}>1. 选择数字人形象</h2>
          {avatars.length === 0 ? (
            <p className="text-sm" style={{ color: "var(--color-body)" }}>暂无可用的已完成形象</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {avatars.map((avatar) => (
                <div key={avatar.id} onClick={() => setSelectedAvatar(avatar)} style={chipStyle(selectedAvatar?.id === avatar.id)}>
                  <div className="truncate font-medium">{avatar.name}</div>
                  <div className="mt-1 text-xs opacity-60">ID: {avatar.id}</div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard>
          <h2 className="mb-3 text-base font-bold" style={{ color: "var(--color-heading)" }}>2. 选择配音声音</h2>
          {voices.length === 0 ? (
            <p className="text-sm" style={{ color: "var(--color-body)" }}>暂无可用的声音</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {voices.map((voice) => (
                <div key={voice.id} onClick={() => setSelectedVoice(voice)} style={chipStyle(selectedVoice?.id === voice.id)}>
                  <div className="truncate font-medium">{voice.name}</div>
                  <div className="mt-1 text-xs opacity-60">ID: {voice.id}</div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard>
          <h2 className="mb-3 text-base font-bold" style={{ color: "var(--color-heading)" }}>3. 视频标题与文案</h2>
          <input
            type="text"
            placeholder="视频标题"
            value={videoTitle}
            onChange={e => setVideoTitle(e.target.value)}
            style={{ ...inputStyle, width: "100%", marginBottom: "12px" }}
          />
          <textarea
            placeholder="输入视频文案内容..."
            value={scriptContent}
            onChange={e => setScriptContent(e.target.value)}
            rows={6}
            style={{ ...inputStyle, width: "100%", resize: "vertical" }}
          />
        </GlassCard>

        <GlassCard>
          <h2 className="mb-3 text-base font-bold" style={{ color: "var(--color-heading)" }}>4. 字幕设置</h2>
          <div className="mb-4 flex items-center gap-3">
            <span className="text-sm" style={{ color: "var(--color-body)" }}>开启字幕</span>
            <button
              onClick={() => setSubtitleSwitch(current => (current ? 0 : 1))}
              className="relative h-6 w-12 rounded-full transition-colors"
              style={{ background: subtitleSwitch ? "var(--color-primary)" : "#CBD5E1" }}
            >
              <span className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all" style={{ left: subtitleSwitch ? "26px" : "2px" }} />
            </button>
          </div>
          {subtitleSwitch === 1 && (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium" style={{ color: "var(--color-heading)" }}>字体</label>
                <select value={fontId ?? ""} onChange={e => setFontId(e.target.value ? Number(e.target.value) : undefined)} style={{ ...inputStyle, width: "100%" }}>
                  <option value="">默认</option>
                  {fonts.map(font => (
                    <option key={font.id} value={font.id}>{font.nickname || font.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium" style={{ color: "var(--color-heading)" }}>大小</label>
                <input type="number" value={fontSize} onChange={e => setFontSize(Number(e.target.value))} min={8} max={72} style={{ ...inputStyle, width: "100%" }} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium" style={{ color: "var(--color-heading)" }}>颜色</label>
                <input type="text" value={fontColor} onChange={e => setFontColor(e.target.value)} placeholder="#FFFFFF" style={{ ...inputStyle, width: "100%" }} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium" style={{ color: "var(--color-heading)" }}>位置 (x,y,r)</label>
                <input type="text" value={fontPosition} onChange={e => setFontPosition(e.target.value)} placeholder="0,0,0" style={{ ...inputStyle, width: "100%" }} />
              </div>
            </div>
          )}
        </GlassCard>

        <GlassCard>
          <h2 className="mb-3 text-base font-bold" style={{ color: "var(--color-heading)" }}>5. 视频参数</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: "var(--color-heading)" }}>布局</label>
              <div className="flex gap-2">
                {LAYOUTS.map(item => (
                  <button key={item.value} onClick={() => setVideoLayout(item.value)} style={chipStyle(videoLayout === item.value)}>
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: "var(--color-heading)" }}>分辨率</label>
              <select value={resolution} onChange={e => setResolution(Number(e.target.value))} style={{ ...inputStyle, width: "100%" }}>
                {RESOLUTIONS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: "var(--color-heading)" }}>帧率</label>
              <select value={frameRate} onChange={e => setFrameRate(Number(e.target.value))} style={{ ...inputStyle, width: "100%" }}>
                {FRAME_RATES.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: "var(--color-heading)" }}>时长 (秒)</label>
              <input type="number" value={duration} onChange={e => setDuration(Number(e.target.value))} min={5} max={300} style={{ ...inputStyle, width: "100%" }} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: "var(--color-heading)" }}>导出格式</label>
              <select value={exportFormat} onChange={e => setExportFormat(Number(e.target.value))} style={{ ...inputStyle, width: "100%" }}>
                {FORMATS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: "var(--color-heading)" }}>生成数量</label>
              <input type="number" value={generationCount} onChange={e => setGenerationCount(Number(e.target.value))} min={1} max={10} style={{ ...inputStyle, width: "100%" }} />
            </div>
          </div>
        </GlassCard>

        <div className="flex justify-end">
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="rounded-xl px-8 py-3 text-base font-bold text-white transition-all hover:scale-105 disabled:opacity-50"
            style={{ background: "linear-gradient(135deg, #5CC9FF, #46BFFF 52%, #38DFF5)", boxShadow: "0 14px 28px rgba(70,191,255,0.24)" }}
          >
            {submitting ? "提交中..." : "生成视频"}
          </button>
        </div>
      </div>
    </div>
  )
}
