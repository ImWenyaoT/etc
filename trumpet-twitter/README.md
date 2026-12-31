# trumpet-twitter

Next.js + Tailwind CSS v4 + PostgreSQL 精简社交应用（注册登录、发帖、关注、点赞、时间线；Node 原生 `scrypt` 密码哈希 + Zod 校验）。

```sh
# 根目录先启动 PostgreSQL：docker compose up -d
pnpm dev   # http://localhost:18105
pnpm test  # 使用内存版 PGlite 运行 PG 集成测试
```
