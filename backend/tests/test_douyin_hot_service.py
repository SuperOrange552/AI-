import unittest

from app.services.douyin_hot_service import (
    clean_douyin_video_url,
    classify_douyin_error,
    get_recommended_keywords,
    is_douyin_login_session_running,
    normalize_search_videos,
    pick_media_stream_urls,
    search_videos_by_keyword,
)


class DouyinHotServiceTest(unittest.TestCase):
    def test_recommended_keywords_are_static_fallback_words(self):
        result = get_recommended_keywords()

        self.assertGreaterEqual(len(result), 4)
        self.assertEqual(result[0]["keyword"], "\u0041\u0049\u6570\u5b57\u4eba")
        self.assertEqual(result[0]["rank"], 1)
        self.assertIsInstance(result[0]["hot_value"], int)

    def test_normalize_search_videos_accepts_web_search_shape(self):
        payload = {
            "data": [
                {
                    "aweme_info": {
                        "aweme_id": "7350000000000000001",
                        "desc": "\u0041\u0049\u6570\u5b57\u4eba\u7206\u6b3e\u5f00\u5934\u62c6\u89e3",
                        "author": {"nickname": "\u8fd0\u8425\u7814\u7a76\u793e"},
                        "video": {"cover": {"url_list": ["https://example.com/cover.jpg"]}},
                        "statistics": {"digg_count": 1200, "comment_count": 80, "share_count": 20},
                    }
                }
            ]
        }

        result = normalize_search_videos(payload, keyword="\u0041\u0049\u6570\u5b57\u4eba")

        self.assertEqual(result[0]["title"], "\u0041\u0049\u6570\u5b57\u4eba\u7206\u6b3e\u5f00\u5934\u62c6\u89e3")
        self.assertEqual(result[0]["video_url"], "https://www.douyin.com/video/7350000000000000001")
        self.assertEqual(result[0]["share_url"], "https://www.douyin.com/video/7350000000000000001")
        self.assertEqual(result[0]["cover_url"], "https://example.com/cover.jpg")
        self.assertEqual(result[0]["author_name"], "\u8fd0\u8425\u7814\u7a76\u793e")
        self.assertEqual(result[0]["like_count"], 1200)
        self.assertEqual(result[0]["comment_count"], 80)
        self.assertEqual(result[0]["share_count"], 20)
        self.assertEqual(result[0]["keyword"], "\u0041\u0049\u6570\u5b57\u4eba")
        self.assertEqual(result[0]["rank"], 1)

    def test_search_videos_uses_browser_search_payload(self):
        payload = {
            "data": [
                {
                    "aweme_info": {
                        "aweme_id": "7350000000000000001",
                        "desc": "\u666e\u901a\u6296\u97f3\u641c\u7d22\u7ed3\u679c",
                        "author": {"nickname": "\u666e\u901a\u4f5c\u8005"},
                        "statistics": {"digg_count": 88, "comment_count": 6, "share_count": 3},
                    }
                }
            ]
        }

        result = search_videos_by_keyword(
            "\u0041\u0049\u6570\u5b57\u4eba",
            fetch_payload=lambda keyword, limit: payload,
        )

        self.assertEqual(result[0]["title"], "\u666e\u901a\u6296\u97f3\u641c\u7d22\u7ed3\u679c")
        self.assertEqual(result[0]["video_url"], "https://www.douyin.com/video/7350000000000000001")
        self.assertEqual(result[0]["author_name"], "\u666e\u901a\u4f5c\u8005")
        self.assertEqual(result[0]["like_count"], 88)

    def test_clean_douyin_video_url_keeps_only_video_id(self):
        result = clean_douyin_video_url("https://www.douyin.com/video/7649712653287361835?previous_page=app_code_link")

        self.assertEqual(result, "https://www.douyin.com/video/7649712653287361835")

    def test_pick_media_stream_urls_selects_video_and_audio_streams(self):
        result = pick_media_stream_urls(
            [
                {"url": "https://example.com/page", "content_type": "text/html"},
                {"url": "https://v26-web.douyinvod.com/media-video-hvc1/?x=1", "content_type": "video/mp4"},
                {"url": "https://v26-web.douyinvod.com/media-audio-und-mp4a/?x=2", "content_type": "video/mp4"},
            ]
        )

        self.assertEqual(result["video_url"], "https://v26-web.douyinvod.com/media-video-hvc1/?x=1")
        self.assertEqual(result["audio_url"], "https://v26-web.douyinvod.com/media-audio-und-mp4a/?x=2")

    def test_classify_douyin_error_detects_login_required(self):
        result = classify_douyin_error("\u767b\u5f55\u540e\u5373\u53ef\u641c\u7d22\u66f4\u591a\u7cbe\u5f69\u89c6\u9891")

        self.assertEqual(result["code"], 4601)
        self.assertEqual(result["status"], "need_login")

    def test_classify_douyin_error_detects_profile_locked(self):
        result = classify_douyin_error("user data directory is already in use")

        self.assertEqual(result["code"], 4602)
        self.assertEqual(result["status"], "profile_locked")

    def test_is_douyin_login_session_running_detects_script_command(self):
        processes = [
            {"name": "python.exe", "command_line": "python scripts/douyin_login_session.py"},
            {"name": "python.exe", "command_line": "python other.py"},
        ]

        self.assertTrue(is_douyin_login_session_running(processes))


if __name__ == "__main__":
    unittest.main()
