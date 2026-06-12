import os
import re
import subprocess
import sys
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional
from urllib.parse import quote


RECOMMENDED_KEYWORDS = [
    {"keyword": "AI数字人", "hot_value": 980000, "rank": 1, "label": 1},
    {"keyword": "本地生活", "hot_value": 820000, "rank": 2, "label": 1},
    {"keyword": "探店", "hot_value": 760000, "rank": 3, "label": 1},
    {"keyword": "直播切片", "hot_value": 690000, "rank": 4, "label": 1},
    {"keyword": "短视频带货", "hot_value": 640000, "rank": 5, "label": 1},
    {"keyword": "知识付费", "hot_value": 590000, "rank": 6, "label": 1},
    {"keyword": "美妆测评", "hot_value": 520000, "rank": 7, "label": 1},
    {"keyword": "餐饮创业", "hot_value": 480000, "rank": 8, "label": 1},
]


class DouyinBrowserSearchUnavailable(RuntimeError):
    pass


class DouyinPreviewUnavailable(RuntimeError):
    def __init__(self, message: str, code: int = 4600, status: str = "preview_unavailable"):
        super().__init__(message)
        self.code = code
        self.status = status


SearchPayloadFetcher = Callable[[str, int], Dict[str, Any]]


def is_douyin_login_session_running(processes: List[Dict[str, str]]) -> bool:
    for process in processes:
        command_line = process.get("command_line", "")
        if "douyin_login_session.py" in command_line:
            return True
    return False


def _list_windows_processes() -> List[Dict[str, str]]:
    if os.name != "nt":
        return []
    command = [
        "powershell",
        "-NoProfile",
        "-Command",
        "Get-CimInstance Win32_Process | Select-Object Name,CommandLine | ConvertTo-Json -Compress",
    ]
    result = subprocess.run(command, capture_output=True, text=True, timeout=10)
    if result.returncode != 0 or not result.stdout.strip():
        return []
    import json

    payload = json.loads(result.stdout)
    if isinstance(payload, dict):
        payload = [payload]
    return [
        {"name": str(item.get("Name") or ""), "command_line": str(item.get("CommandLine") or "")}
        for item in payload
        if isinstance(item, dict)
    ]


def open_douyin_login_window() -> Dict[str, Any]:
    processes = _list_windows_processes()
    if is_douyin_login_session_running(processes):
        return {"status": "already_running", "message": "抖音验证窗口已经打开，请在该窗口完成扫码或短信验证。"}

    script_path = Path(__file__).resolve().parents[2] / "scripts" / "douyin_login_session.py"
    if not script_path.exists():
        raise DouyinPreviewUnavailable("抖音验证窗口脚本不存在。", code=4606, status="login_window_unavailable")

    subprocess.Popen(
        [sys.executable, str(script_path)],
        cwd=str(Path(__file__).resolve().parents[2]),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0,
    )
    return {"status": "started", "message": "抖音验证窗口已打开，请在窗口中完成扫码或短信验证。"}


def _first_value(data: Dict[str, Any], keys: List[str]) -> Any:
    for key in keys:
        value = data.get(key)
        if value not in (None, ""):
            return value
    return None


def _get_nested(data: Dict[str, Any], *keys: str) -> Any:
    current: Any = data
    for key in keys:
        if not isinstance(current, dict):
            return None
        current = current.get(key)
    return current


def _to_int(value: Any) -> Optional[int]:
    if value in (None, ""):
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def _first_url(value: Any) -> Optional[str]:
    if isinstance(value, str) and value:
        return value
    if isinstance(value, list):
        for item in value:
            if isinstance(item, str) and item:
                return item
    if isinstance(value, dict):
        return _first_url(value.get("url_list") or value.get("urls") or value.get("uri"))
    return None


def _extract_video_items(payload: Dict[str, Any]) -> List[Dict[str, Any]]:
    candidates = [
        payload.get("data"),
        _get_nested(payload, "data", "data"),
        _get_nested(payload, "data", "list"),
        _get_nested(payload, "data", "items"),
        payload.get("list"),
        payload.get("items"),
    ]
    for candidate in candidates:
        if isinstance(candidate, list):
            return [item for item in candidate if isinstance(item, dict)]
    return []


def _unwrap_aweme(item: Dict[str, Any]) -> Dict[str, Any]:
    nested = item.get("aweme_info") or item.get("aweme") or item.get("item")
    return nested if isinstance(nested, dict) else item


def get_recommended_keywords() -> List[Dict[str, Any]]:
    return [dict(item) for item in RECOMMENDED_KEYWORDS]


def clean_douyin_video_url(url: str) -> str:
    match = re.search(r"(?:douyin\.com/(?:video|note)/|modal_id=)(\d+)", url)
    if match:
        return f"https://www.douyin.com/video/{match.group(1)}"
    if re.fullmatch(r"\d{8,}", url.strip()):
        return f"https://www.douyin.com/video/{url.strip()}"
    raise DouyinPreviewUnavailable("Only douyin video links with a video id can be previewed.", code=4604, status="invalid_url")


def classify_douyin_error(text: str) -> Dict[str, Any]:
    normalized = text.lower()
    if any(marker in text for marker in ["登录后即可", "扫码登录", "验证码登录", "密码登录"]) or "login" in normalized:
        return {"code": 4601, "status": "need_login", "message": "抖音登录态失效，请先完成扫码或短信验证。"}
    if "user data directory is already in use" in normalized or "正在使用" in text or "another browser" in normalized:
        return {"code": 4602, "status": "profile_locked", "message": "抖音浏览器会话正在使用中，请关闭验证窗口后重试。"}
    if any(marker in text for marker in ["验证", "验证码", "安全校验"]):
        return {"code": 4605, "status": "need_verify", "message": "抖音需要人工验证，请先完成验证后重试。"}
    return {"code": 4600, "status": "preview_unavailable", "message": "抖音预览暂时不可用，请稍后重试或打开原视频。"}


def normalize_search_videos(payload: Dict[str, Any], keyword: Optional[str] = None) -> List[Dict[str, Any]]:
    videos: List[Dict[str, Any]] = []
    for index, item in enumerate(_extract_video_items(payload), start=1):
        aweme = _unwrap_aweme(item)
        stats = aweme.get("statistics") if isinstance(aweme.get("statistics"), dict) else {}
        author = aweme.get("author") if isinstance(aweme.get("author"), dict) else {}

        aweme_id = _first_value(aweme, ["aweme_id", "item_id", "video_id", "id"])
        video_url = _first_value(aweme, ["share_url", "video_url", "url", "item_url"])
        if not video_url and aweme_id:
            video_url = f"https://www.douyin.com/video/{aweme_id}"
        if not video_url:
            continue

        title = _first_value(aweme, ["desc", "title", "preview_title", "description"]) or "抖音视频"
        cover_url = (
            _first_url(_get_nested(aweme, "video", "cover"))
            or _first_url(_get_nested(aweme, "video", "origin_cover"))
            or _first_url(_get_nested(aweme, "video", "dynamic_cover"))
            or _first_value(aweme, ["cover_url", "cover"])
        )

        videos.append(
            {
                "id": str(aweme_id) if aweme_id else None,
                "title": str(title),
                "video_url": str(video_url),
                "share_url": str(video_url),
                "keyword": keyword,
                "topic_keyword": keyword,
                "cover_url": cover_url,
                "author_name": _first_value(author, ["nickname", "name"]) or _first_value(aweme, ["author_name", "nickname"]),
                "like_count": _to_int(_first_value(stats, ["digg_count", "like_count"]) or aweme.get("digg_count")),
                "comment_count": _to_int(_first_value(stats, ["comment_count"]) or aweme.get("comment_count")),
                "share_count": _to_int(_first_value(stats, ["share_count"]) or aweme.get("share_count")),
                "rank": index,
                "hot_value": _to_int(_first_value(stats, ["digg_count", "like_count"]) or aweme.get("digg_count")),
                "publish_time": None,
            }
        )
    return videos


def fetch_douyin_search_payload(keyword: str, limit: int = 20) -> Dict[str, Any]:
    try:
        from playwright.sync_api import TimeoutError as PlaywrightTimeoutError
        from playwright.sync_api import sync_playwright
    except Exception as exc:
        raise DouyinBrowserSearchUnavailable("当前 Python 环境没有可用的 Playwright，请先安装 playwright 并执行浏览器安装。") from exc

    encoded_keyword = quote(keyword)
    search_url = f"https://www.douyin.com/search/{encoded_keyword}?type=video"
    headless = os.getenv("DOUYIN_BROWSER_HEADLESS", "0") == "1"
    user_data_dir = os.getenv("DOUYIN_BROWSER_USER_DATA_DIR") or str(
        Path(__file__).resolve().parents[2] / ".douyin-browser-profile"
    )

    try:
        with sync_playwright() as playwright:
            context = playwright.chromium.launch_persistent_context(
                user_data_dir=user_data_dir,
                headless=headless,
                viewport={"width": 1440, "height": 900},
                locale="zh-CN",
                user_agent=(
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                    "AppleWebKit/537.36 (KHTML, like Gecko) "
                    "Chrome/124.0.0.0 Safari/537.36"
                ),
            )
            page = context.new_page()
            with page.expect_response(
                lambda response: "/aweme/v1/web/search/item/" in response.url and response.status == 200,
                timeout=30000,
            ) as response_info:
                page.goto(search_url, wait_until="domcontentloaded", timeout=30000)
            payload = response_info.value.json()
            context.close()
            return payload
    except PlaywrightTimeoutError as exc:
        raise DouyinBrowserSearchUnavailable("普通抖音搜索接口等待超时，请确认当前网络可访问抖音，必要时先手动完成登录或验证码。") from exc
    except Exception as exc:
        raise DouyinBrowserSearchUnavailable(f"普通抖音搜索失败: {exc}") from exc


def search_videos_by_keyword(
    keyword: str,
    limit: int = 20,
    fetch_payload: Optional[SearchPayloadFetcher] = None,
) -> List[Dict[str, Any]]:
    clean_keyword = keyword.strip()
    if not clean_keyword:
        return []

    payload_fetcher = fetch_payload or fetch_douyin_search_payload
    payload = payload_fetcher(clean_keyword, limit)
    videos = normalize_search_videos(payload, keyword=clean_keyword)
    return sorted(videos, key=lambda video: video.get("hot_value") or 0, reverse=True)[:limit]


def pick_media_stream_urls(media_items: List[Dict[str, str]]) -> Dict[str, str]:
    video_url = None
    audio_url = None
    for item in media_items:
        url = item.get("url") or ""
        content_type = item.get("content_type") or ""
        if "video/mp4" not in content_type:
            continue
        if not video_url and ("media-video" in url or ("mime_type=video_mp4" in url and "media-audio" not in url and "mp4a" not in url)):
            video_url = url
        if not audio_url and ("media-audio" in url or "mp4a" in url):
            audio_url = url
    if not video_url or not audio_url:
        raise DouyinPreviewUnavailable("未抓到视频流或音频流，可能需要人工验证或视频不可播放。", code=4603, status="stream_not_found")
    return {"video_url": video_url, "audio_url": audio_url}


def fetch_douyin_media_stream_urls(video_page_url: str) -> Dict[str, str]:
    try:
        from playwright.sync_api import sync_playwright
    except Exception as exc:
        raise DouyinPreviewUnavailable("Playwright is not available in the current Python environment.") from exc

    clean_url = clean_douyin_video_url(video_page_url)
    headless = os.getenv("DOUYIN_BROWSER_HEADLESS", "0") == "1"
    user_data_dir = os.getenv("DOUYIN_BROWSER_USER_DATA_DIR") or str(
        Path(__file__).resolve().parents[2] / ".douyin-browser-profile"
    )
    media_items: List[Dict[str, str]] = []

    try:
        with sync_playwright() as playwright:
            context = playwright.chromium.launch_persistent_context(
                user_data_dir=user_data_dir,
                headless=headless,
                viewport={"width": 1440, "height": 900},
                locale="zh-CN",
                user_agent=(
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                    "AppleWebKit/537.36 (KHTML, like Gecko) "
                    "Chrome/124.0.0.0 Safari/537.36"
                ),
            )
            page = context.pages[0] if context.pages else context.new_page()

            def collect_media(response: Any) -> None:
                content_type = response.headers.get("content-type", "")
                url = response.url
                if "video/mp4" in content_type and ("douyinvod" in url or "mime_type=video_mp4" in url):
                    media_items.append({"url": url, "content_type": content_type})

            page.on("response", collect_media)
            page.goto(clean_url, wait_until="domcontentloaded", timeout=30000)
            page.wait_for_timeout(12000)
            page_text = ""
            try:
                page_text = page.locator("body").inner_text(timeout=3000)
            except Exception:
                page_text = ""
            context.close()
    except Exception as exc:
        classified = classify_douyin_error(str(exc))
        raise DouyinPreviewUnavailable(classified["message"], code=classified["code"], status=classified["status"]) from exc

    if page_text:
        classified = classify_douyin_error(page_text)
        if classified["status"] in {"need_login", "need_verify"}:
            raise DouyinPreviewUnavailable(classified["message"], code=classified["code"], status=classified["status"])

    return pick_media_stream_urls(media_items)


def build_preview_ffmpeg_process(video_stream_url: str, audio_stream_url: str) -> subprocess.Popen:
    headers = "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36\r\nReferer: https://www.douyin.com/\r\n"
    command = [
        "ffmpeg",
        "-hide_banner",
        "-loglevel",
        "error",
        "-headers",
        headers,
        "-i",
        video_stream_url,
        "-headers",
        headers,
        "-i",
        audio_stream_url,
        "-map",
        "0:v:0",
        "-map",
        "1:a:0",
        "-c:v",
        "copy",
        "-c:a",
        "aac",
        "-movflags",
        "frag_keyframe+empty_moov+default_base_moof",
        "-f",
        "mp4",
        "pipe:1",
    ]
    return subprocess.Popen(command, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
