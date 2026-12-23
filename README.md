# 目度 MUDU

目度是一个中英双语的审美与设计判断力训练工作台。可以从每日短训开始，也可以单独练习盲测、排版诊所、动效节奏和经典转译，整理自己的审美档案与词库。

项目首页配置为 [mudu.imondo.cn](https://mudu.imondo.cn/)，上线状态待确认。

## 本地运行

从仓库根目录运行以下命令。需要 Node.js 22 或更新版本，以及 Python 3。

```sh
npm run build
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

用浏览器打开 [本地目度](http://127.0.0.1:8000/)。静态应用本身无需安装运行时依赖或配置凭证。

训练记录和词库保存在当前浏览器的本地存储中。从档案页面导出 JSON 可以备份或迁移。换域名或浏览器前，先导出备份，再从目标页面导入。

## 本地验收

```sh
npm ci
npx playwright install chromium
npm test
npm run test:browser
npm run build
```

Linux 环境可用 `npx playwright install --with-deps chromium` 同时安装浏览器系统依赖。已安装兼容 Chromium 的环境可通过 `node tests/browser.mjs /path/to/playwright/index.mjs /path/to/chromium` 指定本地程序。

`dist/` 包含部署所需的静态文件，可托管在站点根路径或子路径。[Netlify 配置](netlify.toml)提供构建命令、产物目录和响应安全头。接入自定义域名和控制自动发布需在托管平台单独设置，接入后再验证 HTTPS。

## 参与项目

阅读[贡献指南](CONTRIBUTING.md)、[安全报告流程](SECURITY.md)和[行为准则](CODE_OF_CONDUCT.md)。

## 许可与图片版权

项目代码采用 [MIT 许可证](LICENSE)。`assets/cases/` 中八张现有案例图明确排除在 MIT 许可范围之外，权利归各自原权利人，再分发授权仍在确认中。这项声明不授予图片使用许可。[第三方声明](THIRD_PARTY_NOTICES.md)

如有版权问题，仓库公开后请[通过 GitHub Issues 通知维护者](https://github.com/clawbotai/mudu/issues/new?template=copyright.yml)。请注明案例或图片位置，避免公开个人信息。维护者会核实，并在需要时下架相关素材。
