import { createContext, useContext, useState, useCallback, type ReactNode } from "react"
import { request, buildQuery } from "../api/client"
import type { ApiResponse, DigitalHumanVoice, VoiceCreateInput, VoiceFilters, PaginatedData } from "../api/types"

interface VoiceState {
  voices: DigitalHumanVoice[]
  total: number
  page: number
  pageSize: number
  loading: boolean
  error: string | null
}

interface VoiceContextType extends VoiceState {
  fetchVoices: (filters?: VoiceFilters) => Promise<void>
  createVoice: (input: VoiceCreateInput) => Promise<DigitalHumanVoice>
}

const VoiceContext = createContext<VoiceContextType | null>(null)

export function VoiceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<VoiceState>({
    voices: [], total: 0, page: 1, pageSize: 10, loading: false, error: null,
  })

  const fetchVoices = useCallback(async (filters?: VoiceFilters) => {
    const targetPage = filters?.page ?? 1
    const targetPageSize = filters?.page_size ?? 10
    setState(s => ({ ...s, loading: true, error: null }))
    try {
      const qs = buildQuery({ page: targetPage, page_size: targetPageSize, status: filters?.status, name: filters?.name })
      const data = await request<PaginatedData<DigitalHumanVoice>>(`/digital-human-voices/${qs}`)
      setState(s => ({
        ...s,
        voices: data.items,
        total: data.total,
        page: targetPage,
        pageSize: targetPageSize,
        loading: false,
      }))
    } catch (e: unknown) {
      setState(s => ({ ...s, loading: false, error: (e as Error).message || "加载失败" }))
    }
  }, [])

  const createVoice = useCallback(async (input: VoiceCreateInput) => {
    const form = new FormData()
    form.set("name", input.name)
    form.set("prompt_text", input.prompt_text)
    form.set("file", input.file)

    const res = await fetch("/api/digital-human-voices/", {
      method: "POST",
      body: form,
    })
    if (!res.ok) {
      const text = await res.text()
      throw new Error(text || `HTTP ${res.status}`)
    }
    const json: ApiResponse<DigitalHumanVoice> = await res.json()
    if (json.code !== 200) {
      throw new Error(json.message || "创建声音失败")
    }
    await fetchVoices({ page: 1, page_size: state.pageSize })
    return json.data
  }, [fetchVoices, state.pageSize])

  return (
    <VoiceContext.Provider value={{ ...state, fetchVoices, createVoice }}>
      {children}
    </VoiceContext.Provider>
  )
}

export function useVoices() {
  const ctx = useContext(VoiceContext)
  if (!ctx) throw new Error("useVoices must be used within VoiceProvider")
  return ctx
}
