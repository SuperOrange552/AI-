// ===== Generic API wrappers =====
export interface ApiResponse<T> {
  code: number
  message: string
  data: T
}

export interface PaginatedData<T> {
  items: T[]
  total: number
  page?: number
  page_size?: number
}

// ===== Digital Human Avatar =====
export interface DigitalHumanAvatar {
  id: number
  name: string
  type: number | null
  status: number | null
  description: string | null
  video_path: string
  audio_path: string | null
  no_green_video_path: string | null
  no_green_cover_image_path: string | null
  human_id: string | null
  created_at: string
  is_deleted: boolean
}

export interface AvatarCreatePayload {
  name: string
  type?: number
  video_path: string
  description?: string
}

export interface AvatarFilters {
  page?: number
  page_size?: number
  type?: number
  name?: string
  status?: number
}

export interface AvatarQualityReport {
  status: "pass" | "warn" | "fail"
  score: number
  summary: {
    width?: number
    height?: number
    fps?: number
    frame_count?: number
    duration?: number
    sample_count?: number
    face_detected_count?: number
    face_pass_rate?: number
    multi_face_count?: number
    multi_face_rate?: number
    avg_face_area_ratio?: number
    face_area_variation?: number
    face_center_movement?: number
    avg_brightness?: number
    avg_blur?: number
    avg_background_change?: number
  }
  warnings: string[]
  blocking_reasons: string[]
  sampled_frames?: Array<Record<string, unknown>>
}

// ===== Digital Human Voice =====
export interface DigitalHumanVoice {
  id: number
  name: string
  file_path: string
  type: number | null
  status: number
  status_msg: string
  sample_audio_url: string | null
  voice_id: string | null
  npy_path: string | null
  created_at: string
  is_deleted: boolean
  type_name: string
  status_name: string
}

export interface VoiceFilters {
  page?: number
  page_size?: number
  status?: number
  name?: string
}

export interface VoiceCreateInput {
  name: string
  prompt_text: string
  file: File
}

// ===== Short Video =====
export interface ShortVideo {
  id: number
  title: string
  status: number
  video_url: string | null
  video_cover: string | null
  type: number
  short_videos_detail_id: number
  user_id: string
  created_at: string
  finished_at: string | null
  is_deleted: boolean
}

export interface VideoCreatePayload {
  user_id?: number
  video_title?: string
  script_content?: string
  video_layout?: number
  resolution?: number
  video_frame_rate?: number
  video_duration?: number
  export_format?: number
  generation_count?: number
  digital_human_avatars_id?: number
  digital_human_avatars_type?: number
  voice_id?: number
  voice_material_type?: number
  voice_voice_id?: string
  voice_path?: string
  subtitle_switch?: number
  font_id?: number
  font_size?: number
  font_color?: string
  font_position?: string
}

export interface VideoFilters {
  page?: number
  page_size?: number
  name?: string
  start_time?: string
  end_time?: string
  video_type?: number
  status?: number
}

// ===== Font =====
export interface Font {
  id: number
  name: string
  nickname: string | null
  font_path: string
}

// ===== Media Asset Workflow =====
export interface MediaAsset {
  id: number
  name: string
  source_type: string
  media_type: string
  original_url: string | null
  original_path: string | null
  video_path: string | null
  audio_path: string | null
  vocal_path: string | null
  transcript_text_path: string | null
  transcript_srt_path: string | null
  task_id: string | null
  status: number
  status_msg: string | null
  created_at: string
  updated_at: string | null
  video_url: string | null
  audio_url: string | null
  vocal_url: string | null
  transcript_text_url: string | null
  transcript_srt_url: string | null
  transcript_text: string | null
}

// ===== Douyin Hot Topics =====
export interface DouyinHotWord {
  keyword: string
  hot_value: number | null
  rank: number | null
  label: number | null
}

export interface DouyinHotVideo {
  id?: string
  title: string
  video_url: string
  share_url?: string
  keyword: string | null
  topic_keyword?: string | null
  cover_url: string | null
  author_name: string | null
  like_count: number | null
  comment_count: number | null
  share_count: number | null
  rank: number | null
  hot_value?: number | null
  publish_time?: string | null
}

export interface DouyinHotOverview {
  hot_words: DouyinHotWord[]
  trending_words: DouyinHotWord[]
}

// ===== Publish Assistant =====
export interface PublishPackageRequest {
  platform: string
  title?: string
  script_content?: string
  hot_words?: string[]
  preferred_theme?: string
}

export interface PublishPackageFromVideoRequest {
  platform: string
  hot_words?: string[]
  preferred_theme?: string
}

export interface PublishPackage {
  platform: string
  theme: string
  title_options: string[]
  copy_options: string[]
  topic_tags: string[]
  publish_text: string
  checklist: string[]
  source_title: string | null
  source_script: string | null
  video_url: string | null
}
