# lleo Photography

Next.js App Router 摄影集。首页在构建时预渲染，照片由 `public/photos/` 中的多尺寸 WebP 提供，作品信息来自 `src/data/photos.json`。

## 开发

使用 Node.js 22 或更新版本。

```sh
npm ci
npm run dev
```

打开 <http://127.0.0.1:3000/>。运行 `npm run build` 生成生产构建，再用 `npm start` 预览。

## Vercel

导入 GitHub 仓库 [leoenchanted/lleo](https://github.com/leoenchanted/lleo)，选择 **Next.js** 预设，并将 `main` 设为生产分支。输出目录使用 Next.js 默认设置。此后推送到 `main` 会触发生产部署。 [Vercel GitHub 部署文档](https://vercel.com/docs/git/vercel-for-github)

摄影集的管理界面运行在作者本机。确认发布后，WebP 照片及公开作品清单通过 Git 同步。

## 启用访问统计

1. 在 Supabase 创建 Free 项目。在项目的 Connect 界面选择 Shared Pooler 的 Transaction 模式，使用它提供的 PostgreSQL 连接地址。 [Supabase 连接文档](https://supabase.com/docs/guides/database/connecting-to-postgres)
2. 在 Vercel 的 Production 环境设置 `ANALYTICS_DATABASE_URL`。如果用 Supabase 集成自动同步了 `SUPABASE_PROJECT_REF` 和 `POSTGRES_URL`，会直接使用同步的连接。
3. 第一次部署前把 `ANALYTICS_SCHEMA_SETUP` 设为 `1`，让生产构建初始化专用表，然后设回 `0`。也可以在已有数据库连接的本机运行 `npm run analytics:setup`，或在 Supabase 的 SQL Editor 运行 `scripts/analytics-schema.sql`。
4. 在 Vercel 的 Production 环境和本机 `.env.local` 设置同一个敏感变量 `ANALYTICS_RANKING_TOKEN`。本机再设置 `ANALYTICS_RANKING_URL` 为生产站的 `/api/analytics/ranking` 完整地址，重启后台后即可查看排行。本机也可用 `ANALYTICS_DATABASE_URL` 直接读取同一数据库。

页脚显示今日访客、今日浏览和累计浏览。访客按北京时间当天的随机浏览器标识去重。页脚可见时每 30 秒读取汇总，线上 CDN 会共享查询结果。打开大图计入对应作品的排行。

统计接口同时处理最多 100 个数据库写入事务。达到上限时，接口返回 429，浏览器用原事件标识短暂退避后重试。照片档案和历年合集按每批 12 张展示，后续图片在加入画廊时才加载。

本机访问默认只读取统计。测试写入时，把 `ANALYTICS_DATABASE_URL` 指向测试数据库，并设置 `ANALYTICS_RECORD_VISITS=1`。
