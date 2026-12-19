# 印序 · 十张图稿，按编号交付

[▶ 在线播放 · 1080p](https://yizhongzhang1227-ops.github.io/saig-29-yinxu/demo/29/)　·　[直接试用](https://yizhongzhang1227-ops.github.io/saig-29-yinxu/)　·　[下载 MP4](https://yizhongzhang1227-ops.github.io/saig-29-yinxu/demo/29/demo.mp4)

**SAIG 第 29 题　 /　 设计稿一键出印刷文件　 /　 04:01**

[观看原片](demo.mp4)　·　[直接下载 MP4](https://raw.githubusercontent.com/yizhongzhang1227-ops/saig-29-yinxu/review-20261219/29/demo.mp4)　·　[十份模拟 PDF 与验收表](acceptance.md)　·　[逐段讲稿](transcript.md)　·　[AI 使用与引用](CITATIONS.md)

[![十份自制模拟 PDF 的实际渲染画面](thumbnail.jpg)](demo.mp4)

同一场咖啡节既有海报，也有台牌、票券和贴纸。乱序选入图稿后，印序按照物料编号配对。先拦住缺稿与重号，再批量生成标有材质、出血和裁切线的单页 PDF。这里使用的是**虚构活动和自制模拟图案**。

## 从哪里开始看

| 时间 | 操作 | 可放大的实测图 |
|---|---|---|
| 01:36 | 只给规格，不给设计稿，观察导出限制 | [缺稿拦截](screens/前端-1-缺稿拦截.png) |
| 01:51 | 十份图倒序选入，核对横版、竖版和方贴 | [配稿总览](screens/前端-2-十款配稿总览.png) |
| 02:43 | 还原重复编号，检查材质与有效分辨率 | [印前检查](screens/前端-3-印前检查通过.png) |
| 03:08 | 按文件逐行核对整批输出 | [十件结构](screens/本机核验-1-十份文件结构.png) |
| 03:17 | 对照实体页面框和上方规格栏 | [海报页面框](screens/本机核验-2-海报页面框.png) · [打开 A01](pdf/入口海报_A01.pdf) |

## 本机复演

[锁定源码版本 763877a](https://github.com/yizhongzhang1227-ops/saig-29-yinxu/tree/763877a0b29e7cca992b80c90cf473592e1840b1)　·　[构建说明](https://github.com/yizhongzhang1227-ops/saig-29-yinxu/blob/763877a0b29e7cca992b80c90cf473592e1840b1/README.md)　·　[本地核验脚本](https://github.com/yizhongzhang1227-ops/saig-29-yinxu/blob/763877a0b29e7cca992b80c90cf473592e1840b1/audit.py)

下载对应源码，使用 Node.js 20 或更新版本，在源码目录运行 `node build.cjs`，再用桌面浏览器打开生成的「印序.html」。可直接用内置十款模拟物料导出，或导入自己的授权文件。

网页在浏览器内存中处理图稿，无远端业务服务器。最后两张图来自独立的本机脚本回读实录导出的 PDF 结构。样稿按 RGB 输出，未实印。对外展示的内容只含模拟成品和演示证据，不附原始设计稿或客户工程。
