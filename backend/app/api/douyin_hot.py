from fastapi import APIRouter, Query
from fastapi.responses import StreamingResponse

from app.schemas.douyin_hot import DouyinHotVideo, DouyinHotWord
from app.schemas.response import ApiResponse
from app.services.douyin_hot_service import (
    DouyinBrowserSearchUnavailable,
    DouyinPreviewUnavailable,
    build_preview_ffmpeg_process,
    fetch_douyin_media_stream_urls,
    get_recommended_keywords,
    open_douyin_login_window,
    search_videos_by_keyword,
)
from app.utils.response_utils import error_response, success_response


router = APIRouter()


@router.get("/recommended-keywords", response_model=ApiResponse[list[DouyinHotWord]])
def recommended_keywords():
    return success_response(data=get_recommended_keywords())


@router.get("/search-videos", response_model=ApiResponse[list[DouyinHotVideo]])
def search_videos(keyword: str = Query(..., min_length=1), limit: int = Query(20, ge=1, le=50)):
    try:
        return success_response(data=search_videos_by_keyword(keyword=keyword, limit=limit))
    except DouyinBrowserSearchUnavailable as exc:
        return error_response(code=503, message=str(exc))


@router.get("/preview-stream")
def preview_stream(url: str = Query(..., min_length=1)):
    try:
        streams = fetch_douyin_media_stream_urls(url)
        process = build_preview_ffmpeg_process(streams["video_url"], streams["audio_url"])
    except DouyinPreviewUnavailable as exc:
        return error_response(code=exc.code, message=str(exc), data={"status": exc.status})

    def iter_video():
        try:
            if not process.stdout:
                return
            while True:
                chunk = process.stdout.read(1024 * 1024)
                if not chunk:
                    break
                yield chunk
        finally:
            process.kill()

    return StreamingResponse(iter_video(), media_type="video/mp4")


@router.post("/open-login-window", response_model=ApiResponse[dict])
def open_login_window():
    try:
        return success_response(data=open_douyin_login_window())
    except DouyinPreviewUnavailable as exc:
        return error_response(code=exc.code, message=str(exc), data={"status": exc.status})
