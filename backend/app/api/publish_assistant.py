from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.short_video import ShortVideo
from app.models.short_video_detail import ShortVideoDetail
from app.schemas.publish_assistant import (
    PublishPackageFromVideoRequest,
    PublishPackageRequest,
    PublishPackageResponse,
)
from app.schemas.response import ApiResponse
from app.services.publish_assistant_service import build_publish_package
from app.utils.response_utils import error_response, success_response
from app.utils.user_utils import get_user_id
from app.utils import media_utils


router = APIRouter()


@router.post("/generate-package", response_model=ApiResponse[PublishPackageResponse])
def generate_package(payload: PublishPackageRequest):
    package = build_publish_package(
        platform=payload.platform,
        title=payload.title,
        script_content=payload.script_content,
        hot_words=payload.hot_words,
        preferred_theme=payload.preferred_theme,
    )
    return success_response(data=package)


@router.post("/videos/{short_video_id}/generate-package", response_model=ApiResponse[PublishPackageResponse])
def generate_package_from_video(
    short_video_id: int,
    payload: PublishPackageFromVideoRequest,
    db: Session = Depends(get_db),
):
    short_video = (
        db.query(ShortVideo)
        .filter(ShortVideo.id == short_video_id, ShortVideo.is_deleted == False, ShortVideo.user_id == get_user_id())
        .first()
    )
    if not short_video:
        return error_response(code=404, message="视频不存在或已删除")

    detail = db.query(ShortVideoDetail).filter(ShortVideoDetail.id == short_video.short_videos_detail_id).first()
    package = build_publish_package(
        platform=payload.platform,
        title=detail.video_title if detail else short_video.title,
        script_content=detail.script_content if detail else short_video.title,
        hot_words=payload.hot_words,
        preferred_theme=payload.preferred_theme,
        video_url=media_utils.convert_path_to_url(short_video.video_url),
    )
    return success_response(data=package)
