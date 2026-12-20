# bootstrap-skills

用于初始化 Bun + TypeScript monorepo 的 Codex Skill。它可以规划项目目录、创建可运行的最小项目，也可以在已有工作区中增加服务端或前端应用。

## 使用方式

将整个 `bootstrap-skills/` 目录复制到目标仓库的 `.agents/skills/` 下，保留 `SKILL.md`、`references/` 和 `agents/` 的相对位置。迁移后无需访问原仓库。

在目标项目中使用 `$bootstrap-skills`，说明需要哪些应用、是否需要数据库，以及希望先看设计还是直接创建文件。

初始化新项目时，Skill 会按实际技术栈裁剪协作规范模板，在项目根目录生成 `AGENTS.md`。已有文件会保留项目特有规则，仅补充本次初始化需要的兼容内容。

Skill 独立采用语义化版本，版本号由 [SKILL.md](SKILL.md) 的 `metadata.version` 维护。首次生成的 `AGENTS.md` 会在首行注释中记录初始化版本，后续合并规则时保留该记录。

**只规划目录**

> 使用 $bootstrap-skills 规划一个包含 API、管理台和后台任务进程的项目。列出应用职责、共享模块及依赖方向，暂不创建文件。

**初始化纯 API 项目**

> 使用 $bootstrap-skills 在当前目录初始化一个 HTTP API 服务，使用 MySQL 和 Drizzle，提供健康检查和单元测试，无需前端。

**为已有项目增加管理台**

> 使用 $bootstrap-skills 为现有 API 增加 React 管理台。沿用现有接口与错误码，抽取两端共用的契约，页面组件先留在管理台内。

## 应用与共享模块

`apps/` 存放有独立运行或构建入口的应用。`packages/` 主要存放多个应用实际复用的代码。应用之间通过接口或消息通信，共享包不依赖应用源码。

例如，一个 API 和两个前端共用接口契约，两个前端还共用组件与主题时，可以这样组织目录。

```text
apps/
  server/       HTTP API
  web/          用户站点
  dashboard/    管理后台
packages/
  shared/       三个应用共用的接口契约和错误码
  ui/           两个前端共用的组件和主题
```

纯 API 项目可以只有 `apps/server/`。如果只有一个管理台，组件通常留在 `apps/dashboard/src/components/`。没有共享需求时可以省略整个 `packages/` 目录。

## 规范索引

| 文档 | 内容 |
| --- | --- |
| [工作区规范](SKILL.md) | Bun workspaces、TypeScript 配置、依赖边界、Just 任务和交付检查 |
| [项目协作模板](references/AGENTS.md) | 用户故事、开发边界、迁移与测试执行权限、验收和交付要求 |
| [服务端组织](references/server.md) | CLI 与配置加载、HTTP 路由、业务和数据访问分层、Error 与 Exception、可执行文件构建 |
| [前端组织](references/frontend.md) | React 路由与布局、页面与组件、请求客户端、状态管理、静态部署与内嵌交付 |
| [测试规范](references/testing.md) | 用户故事与验收标准、Unit 和 E2E 的执行边界、测试库隔离与数据清理 |

需要关系数据库时，默认使用 Drizzle ORM 和 Drizzle Kit，按项目选择 PostgreSQL 或 MySQL。无需数据库时省略相关依赖和迁移流程。

## 验证生成的项目

在新项目根目录安装依赖并运行检查，需要本机已安装 Bun 和 Just。

```sh
bun install
just check
```

| 根命令 | 执行范围 |
| --- | --- |
| `just test-all` | 用户手动运行全部测试，先跑单元测试，通过后串行运行 E2E |
| `just test` | 仅运行单元测试，隔离数据库和外部服务，Agent 可自动执行 |
| `just e2e` | 用户手动运行全部 E2E，跨应用、文件和用例均禁止并发 |
| `just check` | 类型检查、单元测试和构建，按需加入格式检查和 lint |

单元测试通过只说明已验证的部分通过。依赖真实数据库、外部服务或浏览器完整流程的验收项，需单独记录 E2E 结果。
