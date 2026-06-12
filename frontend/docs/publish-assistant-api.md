# 发布助手 API 合约

后端分支：`codex/test-worktree-branch`

前端分支：`codex/douyin-hot-topics-ui`

## 第一版定位

第一版做“发布助手”，不是全自动发布。页面负责选择视频、选择平台、输入或选择热点词，然后调用后端生成发布包。用户确认后复制文案或打开平台发布页。

## 生成发布包

`POST /api/publish-assistant/generate-package`

请求：

```json
{
  "platform": "douyin",
  "title": "AI数字人获客案例",
  "script_content": "用一个数字人视频，把产品卖点讲清楚，让客户主动咨询。",
  "hot_words": ["AI数字人", "短视频获客"],
  "preferred_theme": "AI营销获客"
}
```

## 按已有视频生成发布包

`POST /api/publish-assistant/videos/{short_video_id}/generate-package`

请求：

```json
{
  "platform": "douyin",
  "hot_words": ["AI数字人", "短视频获客"],
  "preferred_theme": "AI营销获客"
}
```

## 返回

```json
{
  "code": 200,
  "message": null,
  "data": {
    "platform": "douyin",
    "theme": "AI营销获客",
    "title_options": ["AI数字人获客案例"],
    "copy_options": ["发布文案候选"],
    "topic_tags": ["#抖音热点", "#短视频", "#AI数字人"],
    "publish_text": "标题 + 文案 + 话题",
    "checklist": ["发布前检查项"],
    "source_title": "AI数字人获客案例",
    "source_script": "原始脚本",
    "video_url": "/data/video/demo.mp4"
  }
}
```

## 前端建议

- 新增页面：`/publish-assistant`
- 平台选择：抖音、快手、视频号、小红书
- 输入来源：已有视频、手动标题/脚本、抖音热点页带来的热点词
- 输出区域：标题候选、文案候选、话题标签、最终发布文案、发布前检查清单
- 第一版按钮：复制发布文案、打开平台发布页
- 后续升级：官方 API 发布、Playwright 发布、定时发布、多账号矩阵
