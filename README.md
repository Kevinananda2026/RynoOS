<div align="center">

<img src="Theme/Icon/rynoos_logo.svg" alt="RynoOS" width="96" height="96">

# RynoOS

**跑在浏览器里的桌面操作系统 · 27.1**

纯 HTML + CSS + JavaScript，无需后端，打开即用。所有数据只保存在你自己的浏览器里。

[**在线体验**](https://rynoos.pages.dev/27.1/) · [English README](README_EN.md) · [License: GPLv3](LICENSE)

</div>

---

> **关于本仓库**：本仓库存放 RynoOS 27.1 的完整源码（对应官网版），供下载、学习与二次开发。
> 想要直接体验或使用成品，请前往 [Releases](../../releases) 下载发行版，点发行版页面的「下载源代码 .zip」按钮即可获取打包好的完整系统；本仓库不直接上传 `.zip` 压缩包。

## 这是什么？

RynoOS 是一个用 Web 技术实现的仿真桌面系统：开机引导（OOBE）、锁屏登录、任务栏、开始菜单、多窗口、贴靠布局、虚拟文件系统、设置中心、通知中心、控制中心、小组件，以及内置 AI 助手 **Daola**。

项目是 [**FluentOS-On-Web**](https://github.com/YoYoPAN1115/FluentOS-On-Web) 的二次开发与延续版本，由 KevinAnanda 持续维护。

## 快速开始

无需构建工具，把仓库文件放到任意静态 HTTP 服务器下即可：

```bash
# 方式一：Python
python -m http.server 8000

# 方式二：Node.js
npx serve .
```

然后浏览器访问 `http://localhost:8000/`。首次进入会走开机引导（OOBE），默认 PIN：**1234**。

> 直接双击 `index.html` 以 `file://` 打开也能运行，但部分浏览器能力（预加载、摄像头、定位等）会受限，推荐使用本地 HTTP 服务。

## 主要特性

- 🖥️ **完整桌面体验**：OOBE、锁屏、登录、多窗口、任务视图、贴靠布局
- ✨ **「问问Daola」液态玻璃条**：任务栏 Win11 风格搜索按钮，WebGL2 多通道玻璃渲染，支持提问、思考六点环、自适应回答、灰色问题条与铅笔修改
- 🤖 **Daola AI（纯本地优先）**：离线连续对话引擎，记住话题与昵称，支持指代追问；本地词库答不上来会诚实说明，开发者可在 `Daola/Ai.txt` 中扩充问答
- 🧠 **透明本地记忆**：记忆开关在 OOBE 中明确询问；保存时显示「正在保存记忆 → 记忆保存成功」且常驻回答顶部，可在「Daola-记忆管理」查看/单删/全删/开关；违法违规内容与身份冒充一律拒记
- 🔑 **自填 API（可选）**：如果你自己在本机填写 OpenAI 兼容接口，RynoOS 不提供大模型服务、不预置或云端保存 Key；系统提示词中已包含记忆命令、违法拒记与身份防冒充规则
- 📁 **文件管理与办公套件**：虚拟文件系统、文字/表格/演示文件预览与编辑
- ⚙️ **系统设置**：账户、个性化、应用、语言、隐私、Daola AI、开发者中心
- 🌐 **六种语言**：简体中文、English、ภาษาไทย（泰文）、日本語、繁體中文、Bahasa Melayu
- 🎨 **Fluent / Win11 设计语言**：云母、亚克力、圆角动效、深色模式
- 📱 **PWA 友好**：可安装到桌面

## 目录结构

| 路径 | 说明 |
|---|---|
| `index.html` | 系统入口页面与 OOBE 结构 |
| `css/` | 系统、应用、玻璃条、记忆管理等样式 |
| `js/core/` | 状态、存储、i18n、Daola 玻璃/记忆/本地对话等核心模块 |
| `js/ui/` | 桌面、窗口、任务栏、OOBE、玻璃条等界面模块 |
| `js/apps/` | 文件、浏览器、设置、Daola AI 等内置应用 |
| `Daola/Ai.txt` | Daola 离线词库（可自行添加问答） |
| `Theme/` | 壁纸、图标、预载素材 |
| `docs/` | 项目文档 |

## 隐私与合规

- 本项目是纯静态页面，不收集个人数据，不做商业收费，所有系统数据保存在浏览器本地（localStorage / IndexedDB）。
- RynoOS 官方不提供大模型接口、不预置 API Key、不在云端保存 Key；如使用 API，由用户在本机自行填写，请求从用户浏览器直接发往其配置的端点。
- 哔哩哔哩 Toy 版是独立分支，遵循平台合规要求（零站外跳转、零外部 iframe、零外部服务请求、严格 CSP），与本官网版源码不同。

详见 [商标声明](https://rynoos.pages.dev/trademark.html) 与 [关于与隐私](https://rynoos.pages.dev/about.html#privacy)。

## 开源许可

本项目为二次开发，**沿用原 NyouOS 时期的许可声明**（完整文本见 [LICENSE](LICENSE)）：

- 上游原项目 **FluentOS-On-Web**：Copyright (c) YoYoPAN1115，MIT License
- NyouOS / RynoOS 的修改与新增部分：Copyright (C) KevinAnanda，GNU General Public License v3（或更新版本）

自本 fork 起，项目整体按 GPLv3 分发，并保留上游 MIT 所要求的原版权声明。如果你分发修改版或部署成公开网站，须同样以 GPLv3 开源并保留原作者与本项目版权声明。

## 第三方商标

应用商店中出现的微信、支付宝、淘宝、京东、抖音、Bilibili、QQ 音乐等名称与图标，仅用于说明第三方应用来源，其商标与图形版权归各自所有者所有。RynoOS 与上述公司无任何关联或授权关系。“Fluent Design” 是微软的设计语言，本项目与微软无关联。

## 联系

- 官方邮箱：<nyouos@163.com>
- GitHub：<https://github.com/Kevinananda2026/RynoOS>
- 官网：<https://rynoos.pages.dev>

---

<div align="center">

© 2025-2026 **KevinAnanda** · Fork of [FluentOS-On-Web](https://github.com/YoYoPAN1115/FluentOS-On-Web) by YoYoPAN1115 · MIT / GPLv3

</div>
