# 首页短剧维护

全球站和大陆站共用 `data/series.toml`。简体和繁体中文首页只读取 `bilibili`，其余语言只读取 `youtube`。平台跟随页面语言。切换站点构建环境不会改变来源，也不需要 IP 服务。没有对应平台信息的剧集会跳过。

## 全局开关与示例

文件首行的 `enabled = false` 隐藏专区和首页导航入口。设为 `true` 恢复。没有可用剧集时对应语言也会隐藏专区。以下为实际配置节选，追加剧集时只复制从 `[[episodes]]` 开始的部分。

```toml
enabled = true

[[episodes]]
id = "savings"
order = 10
published = true
duration = "02:14"
[episodes.title]
zh = "我也有存款"
zh-hant = "我也有存款"
en = "I’ve Got Savings Too!"
[episodes.bilibili]
id = "BV1CMUXztEwF"
aid = "117836336923759"
cid = "44712200099"
cover = "savings-zh.webp"
embed = true
[episodes.youtube]
id = "KjG-4XcAZyM"
cover = "savings-en.webp"
embed = true
```

外链根据各自 ID 自动生成，格式为 `https://www.bilibili.com/video/{id}/` 和 `https://youtube.com/shorts/{id}`，可避免播放器和外链指向不同剧集。只提供一个平台时，删除另一个平台的子表。每次修改后均需重新构建发布。

## 追加一集

1. 哔哩哔哩使用本站竖版封面。YouTube 嵌入由平台展示原生画面。外链集也建议提供封面。请在 `static/assets/series/` 放入有权使用的 9:16 WebP 封面，推荐 540 × 960 像素。文件名保持唯一。换图时使用新文件名，以避免旧缓存。
2. 复制现有的一个 `[[episodes]]` 块。更新稳定的 `id`，用 `order` 数字升序排列。先设 `published = false`。更新 `duration` 和 `[episodes.title]`。语言键为站点语言代码，如 `zh`、`zh-hant`、`en`、`ja`。缺少翻译时，繁中回退简中，其余语言回退英文。
3. 只保留已发布的平台子表。B 站从官方分享代码填写 BV 号、aid 和 cid，数字 ID 用引号包住。当前播放器对应单集单 P。YouTube 从 Shorts 链接取 11 位 ID，不带分享参数。将中文竖版文件名填入 `[episodes.bilibili]` 的 `cover`。YouTube 的 `cover` 仅在外链模式使用。模板自动生成官方播放地址和视频页链接。
4. 用实际页面检查平台是否允许外嵌。只有确认可嵌时才设 `embed = true`。缺省或 false 会保留明确的原平台外链。需要登录、年龄验证或不允许外嵌的内容使用这个设置。不要把平台提供的 HTML 直接写进配置。
5. 设 `published = true`，在本地构建检查。不要将演示剧集放入发布数据。

## 预览与回归

用包含固定版本 Pebble 子模块的仓库和 Hugo 0.173.0 执行：

```sh
npm run build
npm run build:cn
python3 -m http.server --bind 127.0.0.1 --directory public 8080
```

检查 `/zh/#stories`、`/zh-hant/#stories`、`/#stories` 和 `/ja/#stories`。大陆版可将命令中的 `public` 改为 `public-cn`。用 HTTP 预览，直接打开 HTML 文件可能导致平台拿不到所需的来源信息。

- YouTube 和没有配置封面的哔哩哔哩嵌入会在进入视区时加载。关闭脚本后保留原站链接。`embed = false` 的剧集使用标明平台的整卡外链。
- 保留平台的播放按钮、品牌、控制栏和全屏。仅哔哩哔哩在视频底部显示透明渐变、标题和时长，悬停或播放器取得焦点后淡出，重新加载时恢复。YouTube 不加遮罩和底栏。
- 宽度不足时显示左右按钮和可见集数范围。支持触摸、Tab、方向键、Home 和 End。
- 鼠标悬停时卡片回正。带封面的哔哩哔哩卡片在悬停时加载原生播放器，关闭自动播放。加载完成后封面淡出，点击原生控件播放。仅预览时移开鼠标会恢复封面和倾斜。悬停其他卡片不会停止当前播放器。
- 直接点击封面、触屏轻点封面或键盘 Enter、空格激活封面时才请求播放，浏览器若限制播放可使用原生控件。减少动态效果时取消过渡。
- 跨域无法准确读取播放状态。原生播放器一旦获得焦点，即使暂停或仅操作控件也保留画面，防止移开鼠标中断播放。切换到另一播放器、卡片完全离开视区或离开页面时释放上一个播放器。
- 更新 Pebble 前检查 `layouts/index.html` 的下载区插入点。主题结构不匹配会让构建报错。
