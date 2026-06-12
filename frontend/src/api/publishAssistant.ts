import { request } from "./client"
import type { PublishPackage, PublishPackageFromVideoRequest, PublishPackageRequest } from "./types"

export function generatePublishPackage(payload: PublishPackageRequest) {
  return request<PublishPackage>("/publish-assistant/generate-package", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export function generatePublishPackageFromVideo(videoId: number, payload: PublishPackageFromVideoRequest) {
  return request<PublishPackage>(`/publish-assistant/videos/${videoId}/generate-package`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}
