# dsh-client-ui-interaction-notify

为 DSH（DeepSeek Harness）桌面端的**待处理交互**和**回合结束**弹系统通知：窗口不在前台时，agent 提问、请求确认计划、请求工具权限，都会在 Windows 通知中心 / macOS 通知中心（Linux 上是桌面环境的通知服务）弹一条通知，点击即把窗口拉到前台。Web 客户端本身不发系统通知，所以回合结束的那条也由本插件补上。

## 行为

- 监听 `ctx.uiSession.sessionStatus` 里每一类待处理交互：
  - `question` / `plan-review`（`ask_user_question` 提问、计划确认）→ 「DSH 需要你的回答」/「DSH 需要你确认计划」
  - `approval`（工具权限授权弹窗）→ 「DSH 等待你的授权」，正文是「工具名：理由」
- 监听 `ctx.uiSession.sessionStatus` 里每个会话的 `running`：`true → false`（且窗口不在前台）时弹「DSH 已完成」，正文是会话标题，自带的回合结束通知等价物。是否常驻由 `stickyTurnComplete` 决定（默认 `false`，与桌面端自带那条一致；本仓库的 patch 里设为 `true`）；同一会话再次完成时，会先关掉上一条再弹新的。
- 多题合并成一条，正文取第一题；卡片被回答、取消或会话解绑后通知自动关闭。
- 通知图标用内嵌的 DSH NEXT app icon（192×192 PNG，data URI，取自安装包的 `build/app-icon.png`），不依赖站点 favicon，浏览器和桌面壳里都显示当前的 DSH NEXT 图标。不要用 Web favicon（`dsh-web-frontend/dist/icon-192.png`），那还是 NEXT 之前的鲸鱼标志。
- 页面加载时已存在的卡片不会补弹，避免刷新页面刷屏。
- 弹不弹的判定（`onlyWhenUnfocused: true` 时）：
  - 窗口不在前台（`document.visibilityState === "hidden" || !document.hasFocus()`，被别的程序盖住也算）→ 弹；
  - 窗口在前台，但这条卡片属于**主视图没在显示的那个会话**（别的会话在等回答，你正在看当前会话）→ 弹；
  - 窗口在前台且这条卡片就在你眼前 → 不弹。
- `onlyWhenUnfocused: false` 时无条件弹。

> ⚠️ 不要给 `Notification` 传 `tag`。在 Electron + Windows 组合下，带 `tag` 的通知会被系统静默丢弃
> （构造成功、`show` 事件不触发、界面无任何提示），去掉 `tag` 就正常显示。去重靠插件内的 `live` Map。

## 配置

配置写在本仓库 `cordis.patch.yml` 的行上（**改动后需重启 DSH NEXT**；Host 半会把配置注入页面全局 `__DSH_INTERACTION_NOTIFY_CONFIG__` 供浏览器半读取）：

```yaml
- insert:
    - id: client-ui-interaction-notify
      name: dsh-client-ui-interaction-notify
      config:
        sticky: true             # true=交互通知必须手动关闭；false=由系统自动消失
        onlyWhenUnfocused: true  # true=窗口在前台时不弹；false=总是弹
        notifyTurnComplete: true # true=回合结束也弹（窗口不在前台时）；false=不弹
        stickyTurnComplete: true # true=回合结束通知也常驻到手动关闭；false=像桌面端自带那条一样自动消失
```

省略的字段回落到默认值 `sticky: true`、`onlyWhenUnfocused: true`、`notifyTurnComplete: true`、`stickyTurnComplete: false`。本仓库的行把 `stickyTurnComplete` 显式设为 `true`，这样回合结束的通知也会一直挂着，不会一闪而过。

## 安装

要求 DSH `>= 0.2.2-0`。在 profile 目录（如 `C:\Users\<你>\.dsh\profiles\desktop`）里：

```powershell
pnpm add "github:fan-yq/dsh-client-ui-interaction-notify"
# 或用本地路径调试：pnpm add "link:C:/path/to/dsh-client-ui-interaction-notify"
```

然后把 `dsh-client-ui-interaction-notify` 加进该 profile `package.json` 的 `dsh.profile.bundles`，重启 DSH NEXT。

## 卸载

从 `dsh.profile.bundles` 中移除该包，删掉依赖，重启。

## 依赖的客户端接口

- `ctx.uiSession.sessionStatus`：每个会话最多一条 `pendingInteraction`（正是输入框上方那张卡片），以及 `running` 标志（回合结束靠它的下降沿判断）
- `ctx.sessions.list`：`retainedBy.mainView` 标记主视图正在显示的那个会话（侧边栏高亮用的是同一信号）
- 配置全局 `__DSH_INTERACTION_NOTIFY_CONFIG__`：由 Host 半通过 `webserver/index-inject` 注入

> 不要用 `sessions.binding(id).session.projections.faceOf('userQuestions')` 做数据源：只有 timed 模式
> （工具 schema 带 `timeout` 参数）的 `ask_user_question` 才会进这条投影，默认的 legacy 工具下投影恒为空，
> 一个提问都看不到。`pendingInteraction` 两种模式都有，而且顺带覆盖了计划确认和权限授权。

## 已知限制

- 点击通知只会 `window.focus()`；内置提问卡片由 legacy 工具发起时没有 `callId`，无法把卡片重新放回输入框位置。

## 开发

客户端半是单个 ESM 文件（`lib/client.js`），在装好的 profile 里改完会被 client HMR 热更（约 500 ms），无需重启；Host 半 `lib/index.js` 的改动需要重启 DSH NEXT。

渲染进程的 `console.log` / `console.warn` 不会进 DSH 桌面日志，只有 `console.error` 会，调试时注意用后者。

## License

[MIT](LICENSE)
