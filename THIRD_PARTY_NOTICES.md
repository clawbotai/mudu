# 第三方依赖与素材

| 项目 | 用途 | 许可或状态 |
| --- | --- | --- |
| Playwright、Playwright Core | 浏览器验收 | Apache-2.0。许可证和声明随各 npm 包提供。 |
| Chromium | 测试浏览器 | Playwright 下载的测试浏览器。相关许可随浏览器分发包提供。 |
| 系统字体 | 界面显示 | 应用使用系统字体栈，构建产物不包含字体文件。 |
| `assets/cases/{stilllife,portrait,nocturne,barragan}-*.jpg` | 四组盲测题，共八张图 | 权利归各自原权利人。来源、权利人身份和再分发授权待核实。 |

静态应用没有第三方运行时包。Playwright 和 Chromium 不进入 `dist/`。项目代码采用 [MIT 许可证](LICENSE)，八张案例图明确排除在该许可证的适用范围之外。

此声明不授予图片的复制或再分发权。公开分发前，请逐张确认并记录图片的原始出处、权利人、许可、署名和使用限制。对缺少授权的素材，应取得许可或换成可再分发的素材。

如有版权问题，仓库公开后请[通过 GitHub Issues 通知维护者](https://github.com/clawbotai/mudu/issues/new?template=copyright.yml)。维护者将核实，并在需要时下架相关素材。
