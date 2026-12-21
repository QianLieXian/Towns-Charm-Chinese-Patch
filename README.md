# Town’s Charm 简体中文补丁

3,417 条语言表记录，覆盖主线、角色互动和任务引导。同步处理时间线、对话气泡及部分好感度通知。保留 OpenGL 兼容启动参数。

**适配游戏版本 0.10.1 Compatibility** · Windows x64 · Android · 汉化日期 2026-12-19 · 非官方汉化 · 仅限成年人

游戏更新后，我可能没法及时跟进汉化。如果新版本用不了补丁，或发现漏译、错译，欢迎[提交 Issue](https://github.com/QianLieXian/Towns-Charm-Chinese-Patch/issues/new)。请写明游戏版本、补丁版本和遇到问题的位置，有截图更好。请勿上传游戏本体或存档。

**2026-12-20 · 安卓修复版 v1.0.1**　同步更新 Godot 资源索引，修复中文资源被截断引起的启动异常。启动时采用 OpenGL ES 3 兼容渲染，避免部分设备的 Vulkan 黑屏。 已在 Android 14 雷电模拟器进入游戏主菜单，未做全流程测试。Windows 补丁保持不变。请使用原版 APK 重新打补丁，沿用上次的本机密钥可覆盖安装旧汉化版。建议先备份存档。

> **2026-12-21 更新：** 已收到此前报告闪退的玩家确认，安卓启动闪退已解决。安卓请使用 [v1.0.1 修复版](https://github.com/QianLieXian/Towns-Charm-Chinese-Patch/releases/tag/v1.0.1)，不用换新版 BAT。此反馈仅确认此前的启动问题，不代表所有机型或全流程已验证。

## Android 版 · 0.10.1

1. 在 **Windows x64 电脑** 上下载 [Towns-Charm-Android-ZH-CN.bat](https://github.com/QianLieXian/Towns-Charm-Chinese-Patch/releases/download/v1.0.1/Towns-Charm-Android-ZH-CN.bat)，与对应的原版 APK 放在同一可写文件夹。不要在手机上运行 BAT。
2. 安装 [JDK 17 或更高版本](https://adoptium.net/temurin/releases/)，确保命令行能运行 java 和 keytool。双击 BAT。缺少 Node.js 24 或 Android Build Tools 35.0.0 时，可按提示输入 y 下载并校验。建议预留 4 GB 空间。
3. 看到 OK 后，把同目录的 **Towns-Charm-0.10.1-ZH-CN.apk** 传到手机安装。原版 APK 保持不变。此补丁不含游戏、签名私钥或存档。

**安装前先备份存档。** 中文包与原版包名相同、签名不同，通常不能覆盖安装。卸载原版可能清空本地存档，无法确认备份可用时请保留原版。补丁首次运行会在 **%LOCALAPPDATA%\ItchChinesePatch** 创建本机签名文件。请私下备份其中的 Towns-Charm.p12 和配套密码文件，后续更新要沿用相同密钥。不要把它们发到 Issues。

适配的原版 APK SHA-256 为 **4d9b34126e14d772c58168f8bedd3ce74e2218b80b040467fca0a01073da605c**。

安卓 BAT SHA-256 为 **d6c727bf1a919f470473a30e7f3c1632f474fe1b700b8ba97e2d86aff0088a89**。

已验证打包、签名和对齐，未在安卓真机上完整试玩。

安卓源码在 android 目录。运行 powershell -NoProfile -File .\build-android.ps1 可重新生成安卓 BAT。

## Windows 版下载与安装

1. 从 [最新正式版](https://github.com/QianLieXian/Towns-Charm-Chinese-Patch/releases/latest) 下载 **Towns-Charm-ZH-CN.bat**，无需下载 Source code。
2. 关闭游戏，把 BAT 放到原版 TC.exe 同一目录。请使用可写目录，勿以管理员身份运行。
3. 双击 BAT，看到安装完成后运行 **CN-Patch\Play-CN.bat**。 中文使用原英文语言槽，若切换过语言，请选回 English。

## 运行环境

需要 Windows PowerShell 5.1 和 Node.js 24 或更新版。缺少 Node.js 时，安装器会询问是否从 nodejs.org 下载便携版 24.14.0，校验 SHA-256 后仅在临时目录使用。也可以预先安装 [Node.js](https://nodejs.org/) 后离线运行。 中文使用本机微软雅黑或宋体。

## 版本核对与卸载

安装器校验 TC.pck 的 SHA-256。不同版本请勿强装。

    3c054181a04ddc1ccd7193858b6d08eaa072e3d2af0c9a53199119f73f965fe8

补丁在本机从原版生成独立副本，请预留至少一份游戏的空间。原版文件不改动，游戏可能共用用户存档。卸载或升级前请备份存档，再移走 CN-Patch 文件夹。安装中断时可检查同级 CN-build- 开头的临时目录。

## 维护译文

修改 [中文源文件](src/zh-CN.json) 的译文，保留键名、占位符与控制标记。 index.json 将各语言表的记录顺序映射到译文键。 在仓库根目录执行 powershell -NoProfile -File .\build.ps1 生成 BAT。提交问题时请提供游戏版本、场景及文字截图，勿上传游戏包或私人存档。

本仓库仅提供非官方翻译与安装工具，不含游戏本体、原版资源、字体或存档。请自行取得正版游戏。译文使用 AI 辅助制作，未逐条实机通关验证，图片内文字可能保留原文。
