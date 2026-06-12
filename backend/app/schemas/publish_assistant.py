from typing import List, Optional

from pydantic import BaseModel, Field


class PublishPackageRequest(BaseModel):
    platform: str = Field("douyin", description="发布平台: douyin/kuaishou/wechat_channels/xiaohongshu")
    title: Optional[str] = Field(None, description="视频标题")
    script_content: Optional[str] = Field(None, description="视频脚本或说明")
    hot_words: List[str] = Field(default_factory=list, description="热点词或用户选择的话题")
    preferred_theme: Optional[str] = Field(None, description="用户手动指定主题")


class PublishPackageFromVideoRequest(BaseModel):
    platform: str = Field("douyin", description="发布平台")
    hot_words: List[str] = Field(default_factory=list, description="热点词或用户选择的话题")
    preferred_theme: Optional[str] = Field(None, description="用户手动指定主题")


class PublishPackageResponse(BaseModel):
    platform: str
    theme: str
    title_options: List[str]
    copy_options: List[str]
    topic_tags: List[str]
    publish_text: str
    checklist: List[str]
    source_title: Optional[str] = None
    source_script: Optional[str] = None
    video_url: Optional[str] = None
