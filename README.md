# iAssetsWeb

iAssets 官网采用 Pebble 主题，全球站和大陆站共用知盈品牌配色。

## 外观与导航图标

`config/_default/params.toml` 中的 `[colors.light]` 和 `[colors.dark]` 分别设置浅色和深色外观。两种外观都用 `#3566E9` 作为主按钮底色，链接和选中项文字由 `secondary` 独立控制。

`[assets]` 下的 `navLogos` 按顺序列出导航图标，首张为静态首帧，`navLogoIntervalMs` 控制切换间隔，默认 5000 毫秒。删除列表即可恢复静态站点图标。页脚、标签页和分享图片沿用 `logo`。

导航栏按 40 像素显示图标。新增款式时，将方形原图导出为保留透明通道和色彩配置的三倍图，再将路径写入列表。示例命令为 `cwebp -resize 120 120 -q 94 -m 6 -metadata icc Classic.png -o static/assets/nav-logos/classic.webp`。

## 预览

在当前目录执行：

```bash
python3 -m http.server 8080
```

然后访问：

- `http://localhost:8080/`
- `http://localhost:8080/zh`
- `http://localhost:8080/zh-hant`
- `http://localhost:8080/en`
- `http://localhost:8080/ja`
- `http://localhost:8080/ko`

## 多语言

与 iAssets App 保持一致：

- `zh-Hans`（简体中文）
- `zh-Hant`（繁體中文）
- `en`
- `ja`
- `ko`

页面支持：

- 浏览器语言自动匹配
- 导航栏手动切换
- URL `?lang=` 参数与语言目录入口

## 通用文章详情页

在对应语言的内容目录中新建 Markdown 文件。例如 `content/zh/guide.md` 会生成全球站的 `/zh/guide/`，大陆站的简中内容放在 `content/zh-cn/`。

```markdown
+++
title = "使用指南"
type = "article"
description = "这里填写可选的文章简介。"
+++

## 新增账户 {#account}

在「添加账户」里选择证券账户。

![券商活动海报](/assets/partners/account-poster.webp "选择券商后查看活动")

> 点击图片打开灯箱，再点图片可放大查看。点击空白处、关闭按钮或按 Esc 返回正文。
```

页面标题由 `title` 生成。正文的二级标题自动组成目录，省略 `{#account}` 时由 Hugo 生成锚点。没有二级标题或设置 `toc = false` 时隐藏目录。独立成段的图片可附图注，行内图片和自带链接的图片保留原有用法。

默认返回当前语言首页，可用 `backHref` 和 `backLabel` 自定义。需要额外按钮时，在头部末尾添加 `[action]`，填写 `label` 和 `href`，可再填 `title` 和 `text`。仅商务合作页用 `kind = "partnership"` 代替 `href`，与首页共用邮件模板，见 [合作与生态](content/zh/partners.md)。

## 官网价格排期

价格表由 Pebble 主题渲染。官网的常规价格放在 `config/_default/languages.toml`（中国大陆构建的中文覆盖在 `config/cn/languages.toml`），排期放在 `data/pricing_schedule.toml`。价格与各语言页面现有的 App Store 链接地区对应。

排期表名由官网语言代码和方案组成，例如 `[[zh.lifetime]]`（简中终身）或 `[[en.yearly]]`（英文年付）。按现有方案币种填入不带币种符号的金额。导入 App Store Connect 排期时，按 Apple 生效时刻表把日期转换成对应商店的 UTC 时刻。

```toml
[[zh.lifetime]]
starts_at = "2027-01-01T00:00:00+08:00"
ends_at = "2027-01-08T00:00:00+08:00"
price = "38"
original_price = "68"
```

开始时间包含在时段内，结束时间不包含。省略 `ends_at` 表示持续生效。同一语言的同一方案时段可以紧邻，不能重叠。省略 `original_price` 会在该时段隐藏划线价。时段外使用语言配置中的价格和划线价。

排期随网站发布，之后浏览器按设备时间自动更新价目表。关闭 JavaScript 时使用语言配置中的价格。未来价格包含在静态页面数据中，请在价格可公开时发布排期。全球站和中国大陆站共用这份配置，实际扣款以 App 内购买页面为准。

## 页脚与活动页渠道

页脚只显示一组媒体图标。Hugo 从当前语言首页的 `home.download.ctaHref` 读取 App Store 地区，按 [渠道配置](data/channel_links.json) 中 `footer` 对应的列表排序。简中使用 `cn`，繁中使用 `tw`，印地语使用 `in`，土耳其语使用 `tr`，其余市场使用 `default`。大陆站通过 `config/cn/params.toml` 的 `social.allowedMarket` 进一步取交集，没有匹配渠道时隐藏图标区域。

市场清单是静态配置。平台上架情况变化时，按 App Store 地区代码增改列表即可。每个平台用 `href` 指定外链，或用 `code` 指定扫码原图。

微信公众号在活动页和页脚共用「Debug客栈」二维码。横幅的二维码在左侧时，可设置 `codeLayout = "left-qr"` 在小屏放大左侧正方形区域，`account` 在标题中显示账号名称。保存图片始终下载完整原图。微信视频号使用独立的太阳码。

页脚和活动正文共用图标与扫码弹窗，提示文字随页面语言切换。修改页脚清单不会改动活动正文的渠道和规则。

在活动页头部启用 `channelButtons = true`，即可在 Markdown 列表里混排主页链接和扫码入口。

```md
- [哔哩哔哩](https://space.bilibili.com/238989334)
- {{< channel-code "wechat-channels" >}}
```

在 `platforms` 里维护名称和图标。活动外链按 `hosts` 匹配域名。扫码入口用平台标识读取 `code` 原图路径，扫码应用名称默认用平台名称，也可以通过 `app` 指定。禁用脚本时仍能查看原图。快手码标注在 2028 年 12 月 19 日前有效，到期前需换图。

## 官网活动排期

在 `content/zh/activities/<活动名>.md` 的 TOML 头部配置活动时间。长期活动省略整个 `[schedule]` 表。以下示例覆盖北京时间 10 月全月。

```toml
[schedule]
starts_at = "2026-10-01T00:00:00+08:00"
ends_at = "2026-11-01T00:00:00+08:00"
```

时间要带时区并加引号。开始时刻生效，结束时刻停止，允许只填一项。首页 `content/zh/_index.md` 的 `detailUrl` 填完整站内路径 `/zh/act/<活动名>/`，`date` 只负责展示。不要使用 Hugo 的 `expiryDate`，以便保留历史页面和旧链接。

过期活动从首页和目录移除，详情显示结束提示并关闭兑奖。浏览器按设备时间更新已打开的页面，关闭 JavaScript 时以构建状态为准。排期会随静态页面公开。运行 `python3 scripts/check-activity-schedule.py` 可用仓库 CI 版本的 Hugo 校验全球站和大陆站的起止边界及旧链接。

## Build version

Production builds publish `/build-version.json` with `YYYYMMDD` plus the short Git commit and the full source commit. Versions are generated during the build; no manual semantic version bump is required.
