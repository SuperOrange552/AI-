import { createContext, useContext, useState, useCallback, type ReactNode } from "react"
import { request, buildQuery } from "../api/client"
import type { DigitalHumanAvatar, AvatarCreatePayload, AvatarFilters, PaginatedData } from "../api/types"

interface AvatarState {
  avatars: DigitalHumanAvatar[]
  total: number
  page: number
  pageSize: number
  loading: boolean
  error: string | null
}

interface AvatarContextType extends AvatarState {
  fetchAvatars: (filters?: AvatarFilters) => Promise<void>
  createAvatar: (payload: AvatarCreatePayload) => Promise<void>
  deleteAvatar: (id: number) => Promise<void>
}

const AvatarContext = createContext<AvatarContextType | null>(null)

export function AvatarProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AvatarState>({
    avatars: [], total: 0, page: 1, pageSize: 10, loading: false, error: null,
  })

  const fetchAvatars = useCallback(async (filters?: AvatarFilters) => {
    const targetPage = filters?.page ?? 1
    const targetPageSize = filters?.page_size ?? 10
    setState(s => ({ ...s, loading: true, error: null }))
    try {
      const qs = buildQuery({ page: targetPage, page_size: targetPageSize, type: filters?.type, name: filters?.name, status: filters?.status })
      const data = await request<PaginatedData<DigitalHumanAvatar>>(`/digital-human-avatars/${qs}`)
      setState(s => ({
        ...s,
        avatars: data.items,
        total: data.total,
        page: targetPage,
        pageSize: targetPageSize,
        loading: false,
      }))
    } catch (e: unknown) {
      setState(s => ({ ...s, loading: false, error: (e as Error).message || "加载失败" }))
    }
  }, [])

  const createAvatar = useCallback(async (payload: AvatarCreatePayload) => {
    await request<DigitalHumanAvatar>("/digital-human-avatars/", {
      method: "POST",
      body: JSON.stringify(payload),
    })
    await fetchAvatars({ page: 1, page_size: state.pageSize })
  }, [fetchAvatars, state.pageSize])

  const deleteAvatar = useCallback(async (id: number) => {
    await request(`/digital-human-avatars/${id}`, { method: "DELETE" })
    setState(s => ({
      ...s,
      avatars: s.avatars.filter(a => a.id !== id),
      total: s.total - 1,
    }))
  }, [])

  return (
    <AvatarContext.Provider value={{ ...state, fetchAvatars, createAvatar, deleteAvatar }}>
      {children}
    </AvatarContext.Provider>
  )
}

export function useAvatars() {
  const ctx = useContext(AvatarContext)
  if (!ctx) throw new Error("useAvatars must be used within AvatarProvider")
  return ctx
}
