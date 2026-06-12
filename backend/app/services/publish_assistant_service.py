from typing import Dict, List, Optional


PLATFORM_DEFAULT_TAGS = {
    "douyin": ["#抖音热点", "#短视频"],
    "kuaishou": ["#快手", "#短视频"],
    "wechat_channels": ["#视频号", "#内容营销"],
    "xiaohongshu": ["#小红书", "#干货分享"],
}

THEME_KEYWORDS = [
    ("AI营销获客", ["ai", "AI", "数字人", "获客", "私域", "营销", "销售"]),
    ("本地生活", ["探店", "本地", "门店", "团购", "餐饮", "美食", "到店"]),
    ("美妆种草", ["美妆", "护肤", "口红", "妆容", "种草"]),
    ("知识干货", ["教程", "方法", "技巧", "拆解", "干货", "案例"]),
]


def _clean_text(value: Optional[str], fallback: str = "") -> str:
    return (value or fallback).strip()


def _normalize_tag(word: str) -> Optional[str]:
    cleaned = word.strip().replace(" ", "")
    if not cleaned:
        return None
    return cleaned if cleaned.startswith("#") else f"#{cleaned}"


def normalize_topic_tags(platform: str, hot_words: List[str], title: str, limit: int = 8) -> List[str]:
    tags: List[str] = []
    for tag in PLATFORM_DEFAULT_TAGS.get(platform, PLATFORM_DEFAULT_TAGS["douyin"]):
        tags.append(tag)
    for word in hot_words:
        tag = _normalize_tag(word)
        if tag:
            tags.append(tag)
    for keyword, matches in THEME_KEYWORDS:
        if any(match in title for match in matches):
            tags.append(_normalize_tag(keyword) or keyword)

    deduped: List[str] = []
    seen = set()
    for tag in tags:
        if tag not in seen:
            deduped.append(tag)
            seen.add(tag)
        if len(deduped) >= limit:
            break
    return deduped


def infer_theme(title: str, script_content: str, hot_words: List[str], preferred_theme: Optional[str] = None) -> str:
    if preferred_theme:
        return preferred_theme.strip()

    haystack = " ".join([title, script_content, " ".join(hot_words)])
    for theme, matches in THEME_KEYWORDS:
        if any(match in haystack for match in matches):
            return theme
    return "短视频内容增长"


def build_title_options(title: str, theme: str, hot_words: List[str]) -> List[str]:
    base_title = title or f"{theme}实战案例"
    lead_word = hot_words[0].strip("# ") if hot_words else theme
    options = [
        base_title,
        f"{lead_word}怎么做？这条视频给你一个参考",
        f"拆解一个{theme}的短视频选题",
    ]
    return list(dict.fromkeys(options))


def build_copy_options(title: str, script_content: str, theme: str, topic_tags: List[str]) -> List[str]:
    summary = script_content[:80].strip(" ，。,.") if script_content else title
    tag_line = " ".join(topic_tags[:5])
    return [
        f"{summary}。如果你也在做{theme}，这条内容可以直接收藏拆解。\n\n{tag_line}",
        f"这条视频的核心是：{summary}。适合用来做选题参考、脚本复刻和账号内容测试。\n\n{tag_line}",
        f"今天分享一个{theme}方向的内容思路：{summary}。先看结构，再决定怎么改成自己的版本。\n\n{tag_line}",
    ]


def build_publish_package(
    *,
    platform: str,
    title: Optional[str] = None,
    script_content: Optional[str] = None,
    hot_words: Optional[List[str]] = None,
    preferred_theme: Optional[str] = None,
    video_url: Optional[str] = None,
) -> Dict[str, object]:
    clean_title = _clean_text(title, "未命名视频")
    clean_script = _clean_text(script_content, clean_title)
    clean_hot_words = [word.strip() for word in (hot_words or []) if word.strip()]
    normalized_platform = platform or "douyin"

    theme = infer_theme(clean_title, clean_script, clean_hot_words, preferred_theme)
    topic_tags = normalize_topic_tags(normalized_platform, clean_hot_words, clean_title)
    title_options = build_title_options(clean_title, theme, clean_hot_words)
    copy_options = build_copy_options(clean_title, clean_script, theme, topic_tags)

    return {
        "platform": normalized_platform,
        "theme": theme,
        "title_options": title_options,
        "copy_options": copy_options,
        "topic_tags": topic_tags,
        "publish_text": f"{title_options[0]}\n\n{copy_options[0]}",
        "checklist": [
            "确认视频画面、字幕和声音无误",
            "确认文案没有夸大承诺或违规表述",
            "确认话题与视频内容一致",
            "发布前检查封面和标题是否适合当前平台",
        ],
        "source_title": clean_title,
        "source_script": clean_script,
        "video_url": video_url,
    }
