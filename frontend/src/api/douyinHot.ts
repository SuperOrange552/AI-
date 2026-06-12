import { buildQuery, request } from "./client"
import type { DouyinHotVideo, DouyinHotWord } from "./types"

export function fetchDouyinRecommendedKeywords() {
  return request<DouyinHotWord[]>("/douyin-hot/recommended-keywords")
}

export function searchDouyinVideos(keyword: string, limit = 20) {
  return request<DouyinHotVideo[]>(`/douyin-hot/search-videos${buildQuery({ keyword, limit })}`)
}
