import { createContext, useContext, useState, useCallback, type ReactNode } from "react"
import { request, buildQuery } from "../api/client"
import type { ShortVideo, VideoCreatePayload, VideoFilters, PaginatedData } from "../api/types"

interface VideoState {
  videos: ShortVideo[]
  total: number
  page: number
  pageSize: number
  loading: boolean
  error: string | null
}

interface VideoContextType extends VideoState {
  fetchVideos: (filters?: VideoFilters) => Promise<void>
  createVideo: (payload: VideoCreatePayload) => Promise<void>
  deleteVideo: (id: number) => Promise<void>
}

const VideoContext = createContext<VideoContextType | null>(null)

export function VideoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<VideoState>({
    videos: [], total: 0, page: 1, pageSize: 10, loading: false, error: null,
  })

  const fetchVideos = useCallback(async (filters?: VideoFilters) => {
    const targetPage = filters?.page ?? 1
    const targetPageSize = filters?.page_size ?? 10
    setState(s => ({ ...s, loading: true, error: null }))
    try {
      const qs = buildQuery({
        page: targetPage,
        page_size: targetPageSize,
        name: filters?.name,
        start_time: filters?.start_time,
        end_time: filters?.end_time,
        video_type: filters?.video_type,
        status: filters?.status,
      })
      const data = await request<PaginatedData<ShortVideo>>(`/short-videos/${qs}`)
      setState(s => ({
        ...s,
        videos: data.items,
        total: data.total,
        page: targetPage,
        pageSize: targetPageSize,
        loading: false,
      }))
    } catch (e: unknown) {
      setState(s => ({ ...s, loading: false, error: (e as Error).message || "加载失败" }))
    }
  }, [])

  const createVideo = useCallback(async (payload: VideoCreatePayload) => {
    await request("/video/create", {
      method: "POST",
      body: JSON.stringify(payload),
    })
  }, [])

  const deleteVideo = useCallback(async (id: number) => {
    await request(`/short-videos/${id}`, { method: "DELETE" })
    setState(s => ({
      ...s,
      videos: s.videos.filter(v => v.id !== id),
      total: s.total - 1,
    }))
  }, [])

  return (
    <VideoContext.Provider value={{ ...state, fetchVideos, createVideo, deleteVideo }}>
      {children}
    </VideoContext.Provider>
  )
}

export function useVideos() {
  const ctx = useContext(VideoContext)
  if (!ctx) throw new Error("useVideos must be used within VideoProvider")
  return ctx
}
