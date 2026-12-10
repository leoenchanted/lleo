# lleo Photography

Next.js App Router 摄影集。公开页面在构建时生成静态产物，照片由 `public/photos/` 中的多尺寸 WebP 提供，作品信息来自 `src/data/photos.json`。

## 开发

使用 Node.js 22 或更新版本。

```sh
npm ci
npm run dev
```

打开 <http://127.0.0.1:3000/>。运行 `npm run build` 可生成静态站点。

## Vercel

导入 GitHub 仓库 [leoenchanted/lleo](https://github.com/leoenchanted/lleo)，选择 **Next.js** 预设，并将 `main` 设为生产分支。此后推送到 `main` 会触发生产部署。站点构建无需管理密码或额外环境变量。[Vercel GitHub 部署文档](https://vercel.com/docs/git/vercel-for-github)

摄影集的管理界面运行在作者本机。确认发布后，WebP 照片及公开作品清单通过 Git 同步。
