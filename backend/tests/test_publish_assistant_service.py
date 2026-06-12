import unittest

from app.services.publish_assistant_service import build_publish_package


class PublishAssistantServiceTest(unittest.TestCase):
    def test_build_publish_package_generates_copy_topics_and_theme(self):
        result = build_publish_package(
            platform="douyin",
            title="AI数字人获客案例",
            script_content="用一个数字人视频，把产品卖点讲清楚，让客户主动咨询。",
            hot_words=["AI数字人", "短视频获客"],
        )

        self.assertEqual(result["platform"], "douyin")
        self.assertEqual(result["theme"], "AI营销获客")
        self.assertIn("AI数字人获客案例", result["title_options"])
        self.assertIn("#AI数字人", result["topic_tags"])
        self.assertIn("#短视频获客", result["topic_tags"])
        self.assertTrue(result["copy_options"][0].startswith("用一个数字人视频"))
        self.assertIn("publish_text", result)

    def test_build_publish_package_deduplicates_and_limits_topics(self):
        result = build_publish_package(
            platform="xiaohongshu",
            title="探店爆款脚本",
            script_content="今天拆一个适合本地商家的探店视频结构。",
            hot_words=["探店", "#探店", "本地生活", "探店", "  "],
        )

        self.assertEqual(result["theme"], "本地生活")
        self.assertEqual(result["topic_tags"].count("#探店"), 1)
        self.assertLessEqual(len(result["topic_tags"]), 8)


if __name__ == "__main__":
    unittest.main()
