# 服务端应用

以下路径相对 `apps/server/`。独立的 `api`、`agent`、`observer` 使用各自的入口、进程配置和生命周期。根据需要选取下面的文件。

```text
src/
  main.ts
  cli/
    app.ts
    commands/serve.command.ts
    actions/serve.action.ts
  core/
    config.ts
    logger.ts
    errors.ts
    exceptions.ts
  http/
    app.ts
    middlewares/
    routes/admin/users/
      users.routes.ts
      users.controller.ts
      users.service.ts
  database/
    connection.ts
    schema.ts
    repos/users.ts
    migrations/
tests/unit/
tests/e2e/
scripts/build.ts
```

## 从进程入口到监听

1. `main.ts` 使用 `@cyberselab/command/app` 的 `runCli`，以 `process.exitCode = await runCli(createCliApp())` 传递退出状态。项目自己的 `cli/app.ts` 调用同一子路径的工厂，传入名称、描述、构建信息和命令注册函数。
2. 在 `cli/commands/*.command.ts` 用 `@cyberselab/command/command` 的 `defineCommand` 声明参数、帮助和 `loadAction`。例如 `loadAction: async () => (await import("../actions/serve.action")).serveAction`。帮助和版本查询不应连接数据库、读取必填业务配置或启动服务。
3. 在 action 中通过 `@cyberselab/command/config` 的 `loadCommandConfig(command, { appName, schema })` 加载配置。独立于 CLI 的入口可用 `@cyberselab/config/load` 的 `loadConfig`。配置模块维护 Zod schema，按命令只校验需要的字段。默认值足以运行时传 `file: { required: false }`。
4. 配置文件、dotenv、进程环境、显式覆盖按此顺序提高优先级。以 `@demo/server` 为例，`DEMO__SERVER__PORT` 对应 `port`。用 schema 转换数字和布尔字符串。保留全局 `--config`、`--set port=4000`，新项目默认严格解析。由配置包管理 dotenv 时，开发、测试和编译产物都要避免 Bun 提前自动加载。
5. `serve.action.ts` 串起配置、日志、依赖检查、应用创建和监听。复杂时抽到 `runtime.ts` 或 `bootstrap/`。必需依赖检查失败时退出并释放已创建的资源。正常关闭时停止接收请求、停止任务并关闭连接池。其他命令如 `migrate` 只初始化自身依赖。

## HTTP 与业务边界

常规 HTTP API 默认用 Hono。让 `http/app.ts` 导出 `createApp(deps)`，组装错误处理、日志、鉴权和路由。监听留在启动层，用 `Bun.serve({ hostname, port, fetch: app.fetch })`。没有 HTTP 需求的进程省略整个 HTTP 层。

以用户列表为例，文件名展示职责划分，简单查询可以合并相邻步骤。

| 文件 | 负责的工作 |
| --- | --- |
| `http/routes/admin/users/users.routes.ts` | 注册列表路径、方法和权限中间件。由上层统一挂载 `/api/admin` |
| `users.controller.ts` | 校验分页参数、读取会话、转换 HTTP 响应 |
| `users.service.ts` | 根据调用者可见范围组织查询，返回业务结果，不依赖 Hono Context |
| `database/repos/users.ts` | 通过注入的数据库连接执行查询，返回持久化结果 |

接口数量多时可改为资源目录下的 `list.ts`、`create.ts` 等操作文件。跨路由业务逻辑上移到应用的 `services/`。第三方客户端放 `externals/` 或 `providers/`，定时任务与队列按需放 `cron/`、`queues/`。只有多个应用共用的契约或独立库才提到工作区包。

## Error 与 Exception

判断依据是调用方能否根据已定义的契约处理这次失败。在 TypeScript 中两者都可继承原生 `Error`，`throw` 和 `catch` 的行为相同。以下是新项目的命名和职责约定。

| 类型 | 定义位置 | 适用场景 | 处理方式 |
| --- | --- | --- | --- |
| `Error` | `core/errors.ts` | 内部故障，如数据库断连、配置无效、程序状态异常 | 保留诊断上下文，包装时用 `cause` 保留原因。内部消息不直接返回调用方 |
| `Exception` | `core/exceptions.ts` | 有明确定义的失败，如参数无效、未认证、用户名已占用 | 定义继承 `Error` 的 `AppException`，携带稳定的 `code`、可公开的 `safeMessage` 和按需提供的 `publicDetails` |

**错误码**是调用方用于判断失败原因的标识。用常量或字面量联合约束取值，发布后保持语义稳定。多个应用消费时可将错误码和响应类型放入 `packages/shared`，异常类和诊断逻辑仍留在服务端。

以创建用户为例，按以下边界处理。

1. Repo 识别数据库驱动和具体约束。仅在确认命中用户名唯一约束时向上层报告该冲突。连接超时、其他约束失败和未知查询错误保留为内部错误。
2. Service 将已确认的冲突转换为 `AppException`，例如 `code = "USERNAME_TAKEN"`、`safeMessage = "用户名已被占用"`。普通未命中查询可由 Repo 返回 `null`，由具体用例决定是否抛出异常。
3. HTTP 层用 Hono `app.onError` 集中处理。先识别 `AppException`，按契约映射状态码（如冲突为 409），只序列化允许公开的字段。请求输入校验失败可在参数解析处转换为 400，避免将内部数据校验错误也归为客户端错误。
4. 其余故障统一返回 500 和通用的 `INTERNAL_ERROR`，在边界记录请求标识与脱敏诊断信息。避免重复记录或直接序列化异常、堆栈、SQL 和凭据。CLI 在执行入口将失败转换成安全提示和非零退出码，启动失败时停止监听流程。

已有项目根据异常类型的定义和现有响应契约判断哪些信息可以公开，保留原有 HTTP 状态、错误码类型和响应字段。

单测至少覆盖一个已定义异常和一个未知故障。断言状态与错误码，并用含敏感标记的模拟错误验证响应没有泄漏内部消息。

## 关系数据库与 Drizzle

需要关系数据库时，默认用 Drizzle ORM 定义表结构和编写查询，用 Drizzle Kit 管理迁移。优先沿用用户指定或已有环境使用的数据库。新项目尚未确定数据库时，先完成无关的应用骨架，在生成方言相关代码前确认选型。

| 数据库 | Drizzle Kit 的 `dialect` | 驱动与 ORM 适配器 | 表结构 |
| --- | --- | --- | --- |
| PostgreSQL | `postgresql` | `postgres` + `drizzle-orm/postgres-js` | `drizzle-orm/pg-core` 的 `pgTable` |
| MySQL | `mysql` | `mysql2/promise`（安装 `mysql2`） + `drizzle-orm/mysql2` | `drizzle-orm/mysql-core` 的 `mysqlTable` |

- 在拥有数据的应用中声明 `drizzle-orm` 和所选驱动，将 `drizzle-kit` 放入开发依赖。只为实际使用的方言生成配置、表定义和迁移。
- 在应用根目录维护 `drizzle.config.ts`。从应用目录执行工具，令 `schema` 指向 `./src/database/schema.ts` 或拆分后的表定义，`out` 指向 `./src/database/migrations`。连接凭据从运行环境读取。
- 在 `database/connection.ts` 创建连接和 Drizzle 实例，由启动层注入 `database/repos/`。事务涉及多个仓储时，由业务层确定事务边界，向各仓储传递同一事务。
- 分开提供 `db-generate` 和 `db-migrate` 入口。前者用 `drizzle-kit generate` 生成供审查的 SQL 和元数据，后者用 Drizzle Kit 或应用的 Drizzle migrator 应用已审查的迁移。已有数据库先核对基线。日常启动、构建和单测不自动迁移或执行 `push`。

## 最小验收

- 无指定业务时用轻量健康检查走通 HTTP。单测直接调用 `app.request()`，覆盖成功和错误路径，用替身注入外部依赖。另测配置覆盖和无效配置拒绝启动。
- 用应用自己的 `scripts/build.ts` 调用 `Bun.build({ compile: ... })` 或 `bun build --compile`。按目标平台输出到根 `dist/`，避免多个应用写同一文件。只有声明需要的静态资源、迁移文件才参与打包。
- 在本机兼容的产物上从源码目录外执行 `--help`，检查无业务配置也能退出。需要单文件部署时额外验证资源不依赖当前目录。交叉编译只报告实际验证到的范围。
