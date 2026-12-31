# TypeScript + Node.js 项目集

五个聚焦标准实践的 TypeScript + Node.js 项目，使用 **Node.js 26 LTS**、**pnpm workspace (`catalog:`)**、**Oxc (`oxlint` + `oxfmt`)** 与 **PostgreSQL**。

| 项目 | 形态 | 说明 |
| --- | --- | --- |
| [nodejs-cli-file-search](./nodejs-cli-file-search/) | Node CLI | BFS 队列文件搜索，零运行时依赖 |
| [json-yaml-xml-parser](./json-yaml-xml-parser/) | Node CLI | JSON / YAML / XML 统一解析（`yaml` + `fast-xml-parser`） |
| [random-red-black-tree-sort](./random-red-black-tree-sort/) | Node CLI | 左倾红黑树随机排序与 LeetCode 经典遍历/校验，零运行时依赖 |
| [web-front-end-snake-game](./web-front-end-snake-game/) | Next.js + PG | 贪吃蛇（队列 + HashSet $O(1)$ 碰撞）与 PostgreSQL 排行榜（`:18104`） |
| [trumpet-twitter](./trumpet-twitter/) | Next.js + PG | 精简社交应用（注册登录、发帖、关注、点赞、时间线，`:18105`） |

## 快速开始

```sh
pnpm install

# 启动本地 PostgreSQL（供 snake-game 与 trumpet-twitter 使用）
docker compose up -d

# 运行 CLI 项目（Node 26 原生直接执行 .ts）
pnpm --filter nodejs-cli-file-search cli search -r .
pnpm --filter json-yaml-xml-parser cli package.json
pnpm --filter random-red-black-tree-sort cli -n 10000

# 启动 Web 项目
pnpm --filter web-front-end-snake-game dev
pnpm --filter trumpet-twitter dev
```

## 全仓库检查

```sh
pnpm check   # format + lint + typecheck + test + build
```
