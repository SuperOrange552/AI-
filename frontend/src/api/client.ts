import type { ApiResponse } from "./types"

const BASE = "/api"

export class ApiClientError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
    this.name = "ApiClientError"
  }
}

export async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${BASE}${path}`
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  })

  if (!res.ok) {
    const text = await res.text()
    throw new ApiClientError(res.status, text || `HTTP ${res.status}`)
  }

  const json: ApiResponse<T> = await res.json()
  if (json.code !== 200) {
    throw new ApiClientError(json.code, json.message || `API ${json.code}`)
  }
  return json.data
}

export function buildQuery(params: Record<string, unknown>): string {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") {
      search.set(k, String(v))
    }
  })
  const qs = search.toString()
  return qs ? `?${qs}` : ""
}
