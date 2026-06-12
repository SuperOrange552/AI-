# 抖音浏览器搜索 API 合约

本合约对应方案 2：不再依赖抖音开放平台 `client_key` / `client_secret`，后端预留浏览器真人搜索入口。

## 推荐关键词

`GET /api/douyin-hot/recommended-keywords`

用于页面初始化展示推荐关键词。该接口是静态兜底数据，不访问抖音官方 API。

响应：

```json
{
  "code": 200,
  "message": null,
  "data": [
    {
      "keyword": "AI数字人",
      "hot_value": 980000,
      "rank": 1,
      "label": 1
    }
  ]
}
```

## 搜索视频

`GET /api/douyin-hot/search-videos?keyword=AI数字人&limit=20`

用于按关键词搜索抖音视频。当前后端已经清理官方 API 依赖，并保留 Playwright 浏览器搜索接入点。

浏览器搜索未接通时响应：

```json
{
  "code": 503,
  "message": "浏览器搜索服务还没有连接。请先在本机 Chrome 登录抖音，下一步再接入 Playwright 真人搜索流程。",
  "data": null
}
```

后续 Playwright 接通后的成功响应：

```json
{
  "code": 200,
  "message": null,
  "data": [
    {
      "id": "7350000000000000001",
      "title": "AI数字人爆款开头拆解",
      "video_url": "https://www.douyin.com/video/7350000000000000001",
      "share_url": "https://www.douyin.com/video/7350000000000000001",
      "keyword": "AI数字人",
      "topic_keyword": "AI数字人",
      "cover_url": "https://example.com/cover.jpg",
      "author_name": "运营研究社",
      "like_count": 1200,
      "comment_count": 80,
      "share_count": 20,
      "rank": 1,
      "hot_value": 1200,
      "publish_time": null
    }
  ]
}
```

## 前端页面

页面：`/douyin-hot-topics`

页面行为：

1. 初始化调用 `/api/douyin-hot/recommended-keywords`。
2. 用户输入关键词或点击推荐关键词。
3. 前端调用 `/api/douyin-hot/search-videos`。
4. 如果返回 `503`，页面展示“需要先连接浏览器登录态”的提示。
5. Playwright 接通后，页面直接展示真实搜索视频列表。

## 站内预览

`GET /api/douyin-hot/preview-stream?url=https%3A%2F%2Fwww.douyin.com%2Fvideo%2F7649712653287361835`

用于在搜索结果页内临时播放抖音视频，不保存到素材库。

实现逻辑：

1. 后端清洗抖音视频链接，只保留 `https://www.douyin.com/video/{id}`。
2. 后端用 Playwright 打开普通抖音视频页。
3. 后端抓取临时 `video/mp4` 视频流和音频流。
4. 后端用 ffmpeg 将视频流和音频流临时合成。
5. 前端 `<video>` 播放后端返回的临时 mp4 stream。

注意：

1. 该接口只用于预览，不会把视频写入本地素材库。
2. 如果抖音触发登录、扫码或短信验证，该接口可能返回失败，需要先在抖音浏览器窗口完成人工验证。
3. 用户点击“导入工作台”后，才进入正式下载和素材处理流程。

## 打开验证窗口

`POST /api/douyin-hot/open-login-window`

用于打开一个长期保持的抖音浏览器窗口，让用户完成扫码、短信验证码或安全验证。该窗口使用 `.douyin-browser-profile/` 保存 cookie。

成功响应：

```json
{
  "code": 200,
  "message": null,
  "data": {
    "status": "started",
    "message": "抖音验证窗口已打开，请在窗口中完成扫码或短信验证。"
  }
}
```

如果窗口已经打开：

```json
{
  "code": 200,
  "message": null,
  "data": {
    "status": "already_running",
    "message": "抖音验证窗口已经打开，请在该窗口完成扫码或短信验证。"
  }
}
```

前端推荐流程：

1. 用户点击“站内预览”。
2. 如果预览失败并返回 `need_login` / `need_verify`，展示“打开验证窗口”按钮。
3. 用户点击“打开验证窗口”。
4. 用户在抖音窗口中完成扫码或短信验证。
5. 用户回到系统页面，点击“我已验证，重试预览”。

预览失败错误码：

```json
{
  "code": 4601,
  "message": "抖音登录态失效，请先完成扫码或短信验证。",
  "data": { "status": "need_login" }
}
```

```json
{
  "code": 4602,
  "message": "抖音浏览器会话正在使用中，请关闭验证窗口后重试。",
  "data": { "status": "profile_locked" }
}
```

```json
{
  "code": 4603,
  "message": "未抓到视频流或音频流，可能需要人工验证或视频不可播放。",
  "data": { "status": "stream_not_found" }
}
```

```json
{
  "code": 4605,
  "message": "抖音需要人工验证，请先完成验证后重试。",
  "data": { "status": "need_verify" }
}
```
