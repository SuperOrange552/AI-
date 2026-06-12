from typing import List, Optional

from pydantic import BaseModel


class DouyinHotWord(BaseModel):
    keyword: str
    hot_value: Optional[int] = None
    rank: Optional[int] = None
    label: Optional[int] = None


class DouyinHotVideo(BaseModel):
    id: Optional[str] = None
    title: str
    video_url: str
    share_url: Optional[str] = None
    keyword: Optional[str] = None
    topic_keyword: Optional[str] = None
    cover_url: Optional[str] = None
    author_name: Optional[str] = None
    like_count: Optional[int] = None
    comment_count: Optional[int] = None
    share_count: Optional[int] = None
    rank: Optional[int] = None
    hot_value: Optional[int] = None
    publish_time: Optional[str] = None


class DouyinHotOverview(BaseModel):
    hot_words: List[DouyinHotWord]
    trending_words: List[DouyinHotWord]
