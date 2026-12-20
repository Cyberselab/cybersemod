---
name: bootstrap-skills
description: 按 CyberseLab 的 Bun + TypeScript monorepo 规范初始化新项目、向 workspace 增加服务端或前端应用，或规划 apps 与 packages 的边界。
---

# 初始化 Bun monorepo

先列出用户需要独立启动、构建或交付的应用，再找出它们共同使用的代码。用户只要求设计时给出目录和依赖关系。要求初始化时直接创建能运行的最小项目，验证后交付。

## 确定应用和模块边界

检查目标目录的 `AGENTS.md`、清单、锁文件、任务入口和已有应用。保留现有命名和工具约定。新项目按下表选取目录，示例名可替换。

| 需求 | 应用 | 可抽取的模块 |
| --- | --- | --- |
| 仅 HTTP API | `apps/server` 或 `apps/api`，二选一 | 默认无需任何包 |
| 仅前端 | `apps/web` | 组件先放应用内 |
| API 和管理台 | `apps/server`、`apps/dashboard` | 两端共用的契约放 `packages/shared` |
| 多个前端 | 如 `apps/web`、`apps/dashboard` | 共用组件和主题放 `packages/ui` |
| 主服务与独立工作进程 | 如 `apps/server`、`apps/agent` | 两端使用的消息协议、校验和类型 |

- **apps/** 存放可执行应用。浏览器应用即使最终嵌入服务端二进制，仍有自己的开发入口和构建过程。随主服务一起运行的定时任务可留在服务内。
- **packages/** 主要存放多个应用复用的模块。单一应用的实现先放应用内。有明确的独立库或设计系统需求时也可单独成包。没有合适内容就省略整个目录，避免预建空的 `shared`、`ui`、`database` 或 `cli`。
- 依赖方向为应用引用包，包之间按职责单向依赖。应用之间通过协议交互，禁止跨目录导入另一个应用的源码。包不反向依赖应用。服务端依赖与浏览器可用的契约分开导出。

## 建立工作区

1. 根 `package.json` 设为私有，声明 `workspaces: ["apps/*", "packages/*"]`。即使暂时没有包，也可保留 glob。按实际可用版本固定 `packageManager`，在根目录执行 `bun install` 并保留一份 `bun.lock`。新项目可在 `bunfig.toml` 设 `[install]` 下的 `linker = "isolated"`。
2. 各应用和包各有 `package.json`、`tsconfig.json` 和 `src/`。默认私有 ESM，名称为 `@项目名/目录名`。依赖由直接使用者声明，内部依赖用 `workspace:*`。根只放共用开发工具和根脚本依赖。内部源码包通过 `exports` 暴露明确子路径，如 `"./http": "./src/http.ts"`。
3. 根 `tsconfig.base.json` 统一 `strict`、`noEmit`、`module: ESNext`、`moduleResolution: Bundler`。子项目继承，服务端声明 Bun 类型，浏览器声明 DOM、Vite 和 React JSX。将测试和构建脚本纳入相应类型检查。
4. 用根 `justfile` 提供统一入口。应用清单负责自身的 `dev`、`build`、`typecheck` 和单测脚本，根按实际应用编排。如 `dev-server` 调用 `bun run --cwd apps/server dev`。跨应用构建逻辑才放根 `scripts/`。忽略依赖、构建产物、运行数据和本地密钥。

## 按应用实施

- 开发可执行服务、CLI 或后台进程时读 [服务端组织](references/server.md)。先走通入口、配置、启动与一个可验证的行为。
- 规划失败处理时区分内部故障（Error）与有明确对外契约的异常（Exception）。由应用边界统一转换响应，前端按稳定错误码处理。已有项目沿用原有协议和类型名。
- 需要关系数据库时，默认使用 Drizzle ORM 和 Drizzle Kit 管理数据访问、表结构和迁移。PostgreSQL 与 MySQL 同等可选，按项目需求确定方言。无需数据库时跳过这部分。
- 开发浏览器应用时读 [前端组织](references/frontend.md)。先走通路由、页面和数据来源。全栈项目对齐两端路径与数据契约。
- 初始化测试入口或实现功能时读 [测试规范](references/testing.md)。根 `justfile` 必须提供 `test`（仅单测）、`e2e`（仅端到端测试）和 `test-all`（先单测，再 E2E）。所有 E2E 套件、文件和用例必须串行执行。将这些约定、执行权限和环境隔离要求写入新项目的 `AGENTS.md`，并将验收标准逐条对应到测试。

## 交付前检查

- 从根运行安装、类型检查、单元测试和构建。新项目将后三项汇总为 `just check`，使用 Biome 时加入格式检查和 lint。Agent 用 `just test` 执行单测。`just e2e` 和 `just test-all` 仅由用户手动运行，均不纳入 `just check`。
- 确认各应用可单独启动，包能通过声明的子路径解析。验证实际选中的应用组合，尤其检查纯 API 构建没有调用前端脚本，纯前端无需启动本地后端。
- 在项目 README 写明各应用职责、开发命令、配置示例、构建产物及验证方式。交付时列出提取了哪些包及其使用者、实际运行结果和未验证项。
