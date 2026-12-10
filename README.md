# dsh-client-ui-interaction-notify

为 DSH（DeepSeek Harness）桌面端的**待处理交互**和**回合结束**弹系统通知：窗口不在前台时，agent 提问、请求确认计划、请求工具权限，都会在 Windows 通知中心 / macOS 通知中心（Linux 上是桌面环境的通知服务）弹一条通知，点击即把窗口拉到前台。Web 客户端本身不发系统通知，所以回合结束的那条也由本插件补上。

每条通知的正文前都带弹出时间（本机时间 `HH:MM:SS`）：系统通知横幅本身不显示时间，通知中心里也要展开才看得到，把时间写进正文就不用再翻。

插件在侧边栏 **插件 → 已安装插件 → 交互通知** 里有自己的配置页（和 dsh-perm-gate 一样点进去就能改），五个开关改完立即生效，写进当前 profile 的补丁文件。

## 行为

- 每条通知的正文是 `15:04:05 · 内容`：时间取通知弹出的本机时刻，放在最前面，长正文被系统截断时也不会把时间截掉。`showTime: false` 可关掉。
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

### 在界面里改（推荐）

侧边栏 **插件 → 已安装插件 → 交互通知 → 打开这个组合包**，页面中间就是「通知设置」：五个开关，改完立刻生效，不需要重启。写入落在当前 profile 的 `cordis.patch.yml`（`- id: client-ui-interaction-notify` 的 `config:`），所以升级插件不会丢。

实现上：Host 半把同名字段声明成 Schemastery `Config` 的 `.volatile()` 字段，`dsh-settings` 因此把这个 row 的表单以 row id（`client-ui-interaction-notify`）暴露出来；浏览器半向 `plugins.bundle.config` 注册配置页，读写这张表单。页面存在 `plugins.bundle.config` 的 slot 里，所以**只有这个组合包处于启用状态时**才看得到。

### 改默认值

本仓库 `cordis.patch.yml` 的行是这个插件的默认层（**改动后需重启 DSH NEXT**；Host 半同时把配置注入页面全局 `__DSH_INTERACTION_NOTIFY_CONFIG__`，供没有设置服务的环境兜底）：

```yaml
- insert:
    - id: client-ui-interaction-notify
      name: dsh-client-ui-interaction-notify
      config:
        sticky: true             # true=交互通知必须手动关闭；false=由系统自动消失
        onlyWhenUnfocused: true  # true=窗口在前台时不弹；false=总是弹
        notifyTurnComplete: true # true=回合结束也弹（窗口不在前台时）；false=不弹
        stickyTurnComplete: true # true=回合结束通知也常驻到手动关闭；false=像桌面端自带那条一样自动消失
        showTime: true           # true=正文前带弹出时间（HH:MM:SS）；false=只有正文
```

省略的字段回落到默认值 `sticky: true`、`onlyWhenUnfocused: true`、`notifyTurnComplete: true`、`stickyTurnComplete: false`、`showTime: true`。本仓库的行把 `stickyTurnComplete` 显式设为 `true`，这样回合结束的通知也会一直挂着，不会一闪而过。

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
- `ctx.slots` + `plugins.bundle.config`：配置页注册在插件管理页的 bundle 配置 slot 上（key 是包名）
- `ctx.configForms.get('client-ui-interaction-notify')`：读写本 row 的设置表单；它同时是通知行为的**实时**配置源，改完下一条通知就按新值走
- 配置全局 `__DSH_INTERACTION_NOTIFY_CONFIG__`：由 Host 半通过 `webserver/index-inject` 注入，没有设置表单服务时兜底

> 不要用 `sessions.binding(id).session.projections.faceOf('userQuestions')` 做数据源：只有 timed 模式
> （工具 schema 带 `timeout` 参数）的 `ask_user_question` 才会进这条投影，默认的 legacy 工具下投影恒为空，
> 一个提问都看不到。`pendingInteraction` 两种模式都有，而且顺带覆盖了计划确认和权限授权。

## 已知限制

- 点击通知只会 `window.focus()`；内置提问卡片由 legacy 工具发起时没有 `callId`，无法把卡片重新放回输入框位置。
- 配置页挂在 bundle 页上，组合包停用或没有 `configForms` 服务时不显示；此时通知仍按 `cordis.patch.yml` 的默认值工作。
- 配置页的开关一次写一个字段，写入串行走设置表单；写入被更高层配置覆盖时页面会标红提示，并回滚乐观状态。

## 开发

客户端半是单个 ESM 文件（`lib/client.js`），在装好的 profile 里改完会被 client HMR 热更（约 500 ms），无需重启；Host 半 `lib/index.js` 的改动（包括 `Config` schema）需要重启 DSH NEXT。

渲染进程的 `console.log` / `console.warn` 不会进 DSH 桌面日志，只有 `console.error` 会，调试时注意用后者。

## License

[MIT](LICENSE)
