# 印序｜本地技术与 AI 使用

### 运行范围

浏览器读取尺寸表和用户选择的图稿，本地检查编号、尺寸、材质和像素密度。JavaScript 与 Canvas 负责绘制和镜像补边，PDF 页面框、裁切线和页眉在本机生成 [1]，多份输出打包为 ZIP [2]。可选单页 PDF 输入由 PDF.js 栅格化 [3]。离线 HTML 与 GitHub Pages 无远端业务服务器、网络请求或在线大模型推理。工程保存需明确导出。只有界面外观偏好使用本机浏览器存储。交付后可用独立脚本 [4] 读取单页结构、出血框、裁切线和图像像素密度。脚本并非印厂认证系统。

### 制作说明

OpenAI Codex [5] 辅助开发、测试、讲稿和演示制作。未推断开发模型版本。桌面演示的中文语音为 macOS Tingting 合成。预置咖啡节使用虚构文字与 Canvas 程序绘制的插画。复演只使用自制样稿。未随公开源码分发客户设计文件或项目归档。工具不做生产色彩认证、专色分版或纸张现场测试。

### 复测

2026 年 12 月 19 日在独立目录测试。原生样稿修改出血后撤销，十份输出通过。逆序选取十张自制 PNG，先确认缺稿阻断，再重新配图、导出，十份通过。重复编号、低分辨率警告、表格导入、工程重开与单页 PDF 导入复测，十份输出通过。使用独立 PDF 解析读取三批各十份文件，尺寸误差小于 0.001 mm，页面各八条裁切线。像素密度描述输出栅格，不保证上传原稿未被放大。PDF.js 的浏览器环境可能提示使用兼容工作模式，仍须目检输入效果。

### 参考资料

[1] Hopding / PDF-LIB contributors. pdf-lib 1.17.1. [PDFPage API](https://pdf-lib.js.org/docs/api/classes/pdfpage) · MIT。

[2] Stuk / JSZip contributors. JSZip 3.10.1. [使用说明](https://stuk.github.io/jszip/) · 采用 MIT。

[3] Mozilla contributors. PDF.js 5.6.205. [项目主页](https://mozilla.github.io/pdf.js/) · Apache-2.0。

[4] py-pdf contributors. pypdf 6.21.4. [项目说明](https://github.com/py-pdf/pypdf) · 可选本机回读工具，独立安装。

[5] OpenAI (2025). [Introducing Codex](https://openai.com/index/introducing-codex/) · 开发辅助工具。

依赖具体分发版本与许可详见 [第三方许可](第三方许可.txt)。网页库接口及项目资料按 2026 年 12 月 19 日的本机版本记录。


## 文字建议更新

印前界面根据自动检查结果，在阻断、待复核或送印前核对三种情况中本地选取一种。仅当打开本机服务且点击「AI 印前建议」时，服务器才会发送对应的预置问题。建议不修改稿件，不放行任何阻断项。

默认使用 DeepSeek V4.1 Flash 1214 [6]，赛事 API 标识为 `deepseek-v4.1-flash-1214`。本机服务可用时显示实时回答。公共页面、离线使用及请求失败时展示同模型预生成示例并明确标注。没有将权重或赛事密钥放入仓库。

[6] DeepSeek. [DeepSeek 官方版本说明，2026-12-14](https://api-docs.deepseek.com/zh-cn/news/news261214/)。赛事标识通过通道返回值另外核实。
