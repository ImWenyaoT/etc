# web-front-end-snake-game

Next.js + Tailwind CSS v4 + PostgreSQL 贪吃蛇（队列 + `Set` $O(1)$ 碰撞检测 + Top 10 排行榜）。

```sh
# 根目录先启动 PostgreSQL：docker compose up -d
pnpm dev   # http://localhost:18104
pnpm test  # 使用内存版 PGlite 运行 PG 集成测试
```
