# 前端应用

以下路径相对 `apps/dashboard/`。独立站点可命名为 `web`，运维控制台可命名为 `console`。默认使用 Vite、React、TypeScript、React Router 和 Tailwind CSS。每个前端有自己的 HTML 入口、开发服务器、路由和构建命令。

```text
index.html
vite.config.ts
src/
  main.tsx
  app.tsx
  routes.tsx
  layouts/dashboard-layout.tsx
  pages/users/
    users-page.tsx
    user-edit-dialog.tsx
  components/
  api/client.ts
  services/users/user-service.ts
  styles.css
```

## 路由与页面

- `main.tsx` 加载全局样式，挂载 React 根节点。`app.tsx` 组装 Provider、会话恢复和路由。简单应用可以在这里直接声明路由。
- 路由增多后用 `routes.tsx` 管理页面、布局嵌套、错误页与导航元数据。守卫有独立逻辑时放 `routes/`。同一份路由元数据可生成侧栏，避免菜单与页面路径各维护一份。需要登录时分别处理检查中、未登录和服务不可用。
- `layouts/` 管理跨页面的外壳和内容出口。`pages/<业务域>/` 放列表、详情和只服务于这些页面的表单、对话框、hooks。文件用 kebab-case，组件用 PascalCase。跨页面复用后再移入应用级 `components/` 或 `hooks/`。
- 表单、弹窗和加载状态优先就近管理。多个页面确需同步的状态再放 `stores/` 或 `state/`。仅为一个页面增加交互时无需引入全局状态库。

## 从页面到服务端

以 `GET /api/admin/users` 为例，页面调用 `listUsers(query)` 并展示加载、空数据、失败和成功状态。`services/users/user-service.ts` 负责接口路径、查询参数和结果转换。`api/client.ts` 统一处理基础地址、认证头、超时和错误解析。小型应用可用 `utils/http-client.ts` 配合少量领域函数。使用实时连接时将连接生命周期和消息分发放在应用的 `lib/` 或 `state/`。

两端共同维护请求或响应时，在 `packages/shared/src/users.ts` 暴露浏览器可用的 DTO 或 schema，经 `@项目名/shared/users` 导入。仅页面使用的筛选状态留在前端。服务端仓储类型、密钥、数据库客户端和日志实现不进入浏览器依赖图。

请求客户端统一解析服务端错误契约。按稳定错误码处理可恢复的业务异常，例如 `USERNAME_TAKEN` 显示在用户名字段旁。保留网络失败、超时和未知服务端故障的区别，提供对应的重试或通用提示。避免匹配消息文案、直接展示原始响应或让页面依赖服务端异常类。

## 何时提取 UI

一个用户编辑对话框通常跟随用户页面。多个页面都用的表格放应用的 `components/`。多个前端共用表格、按钮和主题，或明确要求独立设计系统时，再创建 `packages/ui`。

| 包内路径 | 对外子路径 | 内容 |
| --- | --- | --- |
| `src/components/ui/*.tsx` | `./components/ui/*` | 基础控件，如 Button |
| `src/components/my/*.tsx` | `./components/my/*` | 可复用的组合组件 |
| `src/lib/*.ts` | `./lib/*` | 样式和通用辅助函数 |
| `src/styles/globals.css` | `./styles.css` | 主题变量和基础样式 |

按实际文件配置 `exports`。应用入口引入共享样式，并确认 Tailwind 能扫描包内组件。UI 包通过 props 和事件接收数据，避免依赖某个应用的路由、会话或服务函数。未提取 UI 时保持本地样式与本地组件导入。

## 开发和交付

- 有后端时配置 Vite 开发代理，如转发 `/api`。浏览器使用相对路径，服务端私密配置仅供构建或代理进程读取，避免注入客户端。独立前端按项目约定读取公开 API 地址。
- 静态部署时直接交付 Vite 输出目录。单文件交付时先构建前端，再将资源清单和文件嵌入服务端。根构建只执行一次前端构建。
- 统一 Vite `base`、Router `basename` 和静态挂载前缀。检查首页、嵌套路由直接刷新、CSS 和 JS 请求。SPA 回退只处理页面导航，未知 API 和缺失的资源应保留各自的错误响应。
