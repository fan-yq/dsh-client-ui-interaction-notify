window.__ModuleLoader__.load({
	id: "dsh-client-ui-interaction-notify",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

		const React = require("react");

		/**
		 * Required services: `uiSession` publishes the pending-interaction registry
		 * (`sessionStatus`), the same card source the composer chain renders from;
		 * `sessions` identifies the Session the main view is currently showing, so a
		 * card that the user is already looking at stays quiet; `slots` hosts the
		 * configuration page the Plugins page renders for this bundle; `locale`
		 * carries that page's copy.
		 * The Session projection `userQuestions` is deliberately not used: under the
		 * default legacy `ask_user_question` schema it is always empty, because only
		 * the timed schema declares the `timeout` parameter the projection folds on.
		 */
		const inject = ["sessions", "uiSession", "slots", "locale"];

		/** Fallbacks for a page rendered without the Host half's config global. */
		const DEFAULTS = Object.freeze({
			sticky: true,
			onlyWhenUnfocused: true,
			notifyTurnComplete: true,
			stickyTurnComplete: false,
			showTime: true,
		});

		/** Dictionary namespace owned by this plugin, used by the configuration page. */
		const NS = "interactionNotify";

		/** This bundle's package name: the `plugins.bundle.config` key. */
		const PACKAGE = "dsh-client-ui-interaction-notify";

		/** Profile entry id of this bundle's row: the settings namespace of its form. */
		const NAMESPACE = "client-ui-interaction-notify";

		/**
		 * The DSH NEXT app icon, embedded so a toast gets the current product logo in
		 * both the browser and the desktop shell instead of the page favicon. Source:
		 * `resources/app.asar/build/app-icon.png`, downscaled to 192x192. Do not take
		 * the Web favicon (`dsh-web-frontend/dist/icon-192.png`): it still carries the
		 * pre-NEXT whale mark.
		 */
		const ICON = "data:image/png;base64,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";

		/**
		 * The row's Settings form once the Settings service exposes it. Its accepted
		 * value wins over the page global, so a toggle changed on the plugin's page
		 * applies to the next notification without reloading the page.
		 */
		let configForm = null;

		/**
		 * Resolved behavior of this page. Live values come from the Settings form
		 * when one is served; otherwise the Host half's
		 * `__DSH_INTERACTION_NOTIFY_CONFIG__` global (written into every index
		 * render) is the source.
		 * @returns the resolved config.
		 */
		function behavior() {
			let raw = null;
			try {
				const snapshot = configForm?.getSnapshot?.();
				if (snapshot?.status === "ready" && snapshot.value !== null
					&& typeof snapshot.value === "object") raw = snapshot.value;
			} catch {
				// A failing form only costs live updates, never the toast.
			}
			if (raw === null) {
				const source = globalThis.__DSH_INTERACTION_NOTIFY_CONFIG__;
				raw = source !== null && typeof source === "object" ? source : {};
			}
			return {
				sticky: typeof raw.sticky === "boolean" ? raw.sticky : DEFAULTS.sticky,
				onlyWhenUnfocused: typeof raw.onlyWhenUnfocused === "boolean"
					? raw.onlyWhenUnfocused
					: DEFAULTS.onlyWhenUnfocused,
				notifyTurnComplete: typeof raw.notifyTurnComplete === "boolean"
					? raw.notifyTurnComplete
					: DEFAULTS.notifyTurnComplete,
				stickyTurnComplete: typeof raw.stickyTurnComplete === "boolean"
					? raw.stickyTurnComplete
					: DEFAULTS.stickyTurnComplete,
				showTime: typeof raw.showTime === "boolean" ? raw.showTime : DEFAULTS.showTime,
			};
		}

		/** Whether the user is away from the app window, the same gate the turn-completed toast uses. */
		function awayFromWindow() {
			try {
				return document.visibilityState === "hidden" || !document.hasFocus();
			} catch {
				return true;
			}
		}

		/**
		 * The Session the main view currently renders. The sessions list marks exactly
		 * the viewed row with `retainedBy.mainView`, the same signal the sidebar uses
		 * to highlight the active row.
		 * @param ctx - client root context.
		 * @returns the viewed Session id, or undefined when nothing is selected.
		 */
		function viewedSessionId(ctx) {
			try {
				const rows = ctx.sessions?.list?.getSnapshot()?.byId;
				if (rows === null || typeof rows !== "object") return undefined;
				for (const row of Object.values(rows)) {
					if ((row?.retainedBy?.mainView ?? 0) > 0) return row.id;
				}
			} catch {
				// An unreadable list only costs precision, never the toast.
			}
			return undefined;
		}

		/**
		 * Whether this card is worth a system toast. The window being away always
		 * qualifies; a focused window qualifies too when the card belongs to a Session
		 * the main view is not showing, because the user cannot see that card.
		 * @param ctx - client root context.
		 * @param sessionId - Session the pending card belongs to.
		 * @returns whether to raise a toast.
		 */
		function shouldNotify(ctx, sessionId) {
			if (!behavior().onlyWhenUnfocused) return true;
			if (awayFromWindow()) return true;
			const viewed = viewedSessionId(ctx);
			if (viewed === undefined) return true;
			return sessionId !== viewed;
		}

		/**
		 * Whether a finished turn is worth a system toast. A completed turn leaves no
		 * card behind, so the window being away is the only reason to speak up.
		 * @returns whether to raise a toast.
		 */
		function shouldNotifyTurnComplete() {
			const config = behavior();
			if (!config.notifyTurnComplete) return false;
			if (!config.onlyWhenUnfocused) return true;
			return awayFromWindow();
		}

		/**
		 * The title of the Session whose turn just finished, used as the toast body.
		 * @param ctx - client root context.
		 * @param sessionId - Session that stopped running.
		 * @returns the clipped title, or undefined when the list has none.
		 */
		function sessionTitle(ctx, sessionId) {
			try {
				const row = ctx.sessions?.list?.getSnapshot()?.byId?.[sessionId];
				const title = typeof row?.title === "string" ? row.title.trim() : "";
				if (title !== "") return clip(title);
			} catch {
				// An unreadable list only costs the title, never the toast.
			}
			return undefined;
		}

		/** Title and body for a finished turn. */
		function turnCompletePresentation(ctx, sessionId) {
			return {
				title: "DSH 已完成",
				body: sessionTitle(ctx, sessionId) ?? "Agent 已完成本轮回复",
			};
		}

		/**
		 * Pending-interaction kinds this plugin announces, mapped to their toast
		 * title. `approval` is the permission prompt published by
		 * `dsh-client-ui-approval`, the other two come from `dsh-client-ui-user-questions`.
		 */
		const TITLES = Object.freeze({
			question: "DSH 需要你的回答",
			"plan-review": "DSH 需要你确认计划",
			approval: "DSH 等待你的授权",
		});

		/** Trim a toast body to what the system shell renders before eliding it. */
		function clip(text) {
			return text.length > 160 ? `${text.slice(0, 159)}…` : text;
		}

		/** One pending question card's prompt text. */
		function questionBody(pending) {
			const questions = Array.isArray(pending?.questions) ? pending.questions : [];
			const first = questions[0];
			const text = typeof first?.question === "string" && first.question.trim() !== ""
				? first.question.trim()
				: typeof first?.header === "string" && first.header.trim() !== ""
					? first.header.trim()
					: "Agent 正在等待你的回答";
			const head = questions.length > 1 ? `（共 ${questions.length} 题）` : "";
			return clip(`${head}${text}`);
		}

		/** One pending approval card's text: which tool wants permission, and why. */
		function approvalBody(pending) {
			const tool = typeof pending?.toolName === "string" && pending.toolName.trim() !== ""
				? pending.toolName.trim()
				: "某个工具";
			const reason = pending?.displayReason;
			const copy = reason !== null && typeof reason === "object" && typeof reason.zh === "string"
				? reason.zh
				: typeof pending?.reason === "string"
					? pending.reason
					: "";
			return clip(copy.trim() === "" ? `${tool} 请求授权` : `${tool}：${copy.trim()}`);
		}

		/** Title and body for one pending interaction. */
		function presentationOf(pending) {
			const kind = pending.kind;
			return {
				title: TITLES[kind] ?? "DSH 需要你处理",
				body: kind === "approval" ? approvalBody(pending) : questionBody(pending),
			};
		}

		/**
		 * Local clock time of the notification, `HH:MM:SS`.
		 * @param date - the instant to render.
		 * @returns the zero-padded local time.
		 */
		function clockText(date) {
			const pad = (value) => String(value).padStart(2, "0");
			return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
		}

		/**
		 * The toast body with its timestamp. A notification does not say when it
		 * fired — the Windows and macOS banners show no clock — so the time leads
		 * the body: it stays visible when the shell elides a long line.
		 * @param body - toast body.
		 * @returns the body as shown.
		 */
		function withTime(body) {
			if (!behavior().showTime) return body;
			const text = typeof body === "string" ? body : "";
			return `${clockText(new Date())} · ${text}`;
		}

		/**
		 * Show one system toast. The Notification object is retained in `live` until it
		 * closes: an unreferenced Notification can be collected before the shell ever
		 * displays it.
		 * @param title - toast title.
		 * @param body - toast body.
		 * @param sticky - keep the toast until closed (`requireInteraction`).
		 * @param key - key that ties the toast to its source event.
		 * @param live - toasts still on screen, so they can be closed by key.
		 */
		function showToast(title, body, sticky, key, live) {
			if (typeof Notification !== "function") return;
			if (Notification.permission !== "granted") return;
			if (live.has(key)) return;
			try {
				// No `tag`: on this Electron/Windows pair a tagged notification is
				// dropped silently (constructed, never shown). `live` does the dedupe.
				const notification = new Notification(title, {
					body: withTime(body),
					icon: ICON,
					requireInteraction: sticky,
				});
				live.set(key, notification);
				notification.onclick = () => {
					try {
						window.focus();
					} catch {
						// Nothing else to bring forward.
					}
					notification.close();
					live.delete(key);
				};
				notification.onclose = () => {
					live.delete(key);
				};
			} catch (error) {
				console.error("[interaction-notify] 通知创建失败", error);
			}
		}

		/**
		 * Show one system toast for a pending interaction.
		 * @param ctx - client root context.
		 * @param sessionId - Session the card belongs to.
		 * @param pending - the pending-interaction value published for a session.
		 * @param key - card key that ties the toast to this card.
		 * @param live - toasts still on screen, so settling can close them.
		 */
		function notify(ctx, sessionId, pending, key, live) {
			if (live.has(key)) return;
			if (!shouldNotify(ctx, sessionId)) return;
			const presentation = presentationOf(pending);
			showToast(presentation.title, presentation.body, behavior().sticky, key, live);
		}

		/**
		 * Show one system toast for a finished turn. Whether it sticks is
		 * `stickyTurnComplete` (default false: it dismisses like the desktop shell's
		 * own turn-completed toast).
		 * @param ctx - client root context.
		 * @param sessionId - Session that stopped running.
		 * @param live - completion toasts still on screen.
		 */
		function notifyTurnComplete(ctx, sessionId, live) {
			if (!shouldNotifyTurnComplete()) return;
			// A sticky toast of the same Session would otherwise swallow the next one.
			const previous = live.get(sessionId);
			if (previous !== undefined) {
				try {
					previous.close();
				} catch {
					// Already gone.
				}
				live.delete(sessionId);
			}
			const presentation = turnCompletePresentation(ctx, sessionId);
			showToast(presentation.title, presentation.body, behavior().stickyTurnComplete, sessionId, live);
		}

		/**
		 * Watch the UI status registry. Every Session publishes at most one pending
		 * interaction, which is the same card the composer chain renders: a card
		 * appearing raises one toast, and a card that settles, is dismissed, or leaves
		 * the catalog retires its toast. A Session whose `running` flag falls from true
		 * to false raises the turn-completed toast. The first pass only seeds the seen
		 * sets, so reloading the page stays silent.
		 * @param ctx - client root context.
		 * @returns teardown that also closes every toast still on screen.
		 */
		function watchStatus(ctx) {
			const status = ctx.uiSession.sessionStatus;
			const live = new Map();
			const completed = new Map();
			let seen = new Set();
			let running = new Map();
			let primed = false;

			const scan = () => {
				let snapshot;
				try {
					snapshot = status.getSnapshot();
				} catch {
					return;
				}
				const current = new Map();
				const finished = [];
				for (const [sessionId, entry] of snapshot) {
					const pending = entry?.pendingInteraction;
					if (!pending || typeof pending !== "object") continue;
					if (typeof pending.kind !== "string" || !(pending.kind in TITLES)) continue;
					if (typeof pending.key !== "string") continue;
					current.set(pending.key, { sessionId, pending });
				}
				for (const [sessionId, entry] of snapshot) {
					const wasRunning = running.get(sessionId) === true;
					const isRunning = entry?.running === true;
					running.set(sessionId, isRunning);
					if (wasRunning && !isRunning) finished.push(sessionId);
				}
				for (const sessionId of running.keys()) {
					if (!snapshot.has(sessionId)) running.delete(sessionId);
				}
				const fresh = [];
				for (const [key, value] of current) {
					if (primed && !seen.has(key)) fresh.push({ key, ...value });
				}
				seen = new Set(current.keys());
				// A settled, dismissed, or unbound card retires its toast.
				for (const [key, notification] of live) {
					if (current.has(key)) continue;
					try {
						notification.close();
					} catch {
						// Already gone.
					}
					live.delete(key);
				}
				if (!primed) {
					primed = true;
					return;
				}
				for (const { sessionId, pending, key } of fresh) notify(ctx, sessionId, pending, key, live);
				for (const sessionId of finished) notifyTurnComplete(ctx, sessionId, completed);
			};

			scan();
			const stop = status.subscribe(scan);
			return () => {
				stop();
				for (const notification of [...live.values(), ...completed.values()]) {
					try {
						notification.close();
					} catch {
						// A shell that already dropped the toast needs no cleanup.
					}
				}
				live.clear();
				completed.clear();
			};
		}

		/**
		 * Copy for the configuration page. Registered on the Client locale service
		 * under {@link NS}, so the Plugins page passes the matching `t` down.
		 */
		const DICTIONARIES = {
			zh: {
				"settings.title": "通知设置",
				"settings.description": "保存进当前 profile 的补丁文件，改完立即生效，不需要重启。",
				"settings.loading": "正在读取配置…",
				"settings.unavailable": "配置暂不可用：当前 DSH 没有提供设置表单服务。",
				"settings.readOnly": "当前 profile 的配置是只读的，无法在这里修改。",
				"settings.saving": "保存中…",
				"settings.saved": "已保存",
				"settings.saveFailed": "保存失败：可能是更高层的配置覆盖了这个值。",
				"settings.sticky.title": "待处理通知常驻",
				"settings.sticky.hint": "问题、计划确认和权限请求的通知一直留着，直到你手动关闭。",
				"settings.onlyWhenUnfocused.title": "只在窗口不在前台时通知",
				"settings.onlyWhenUnfocused.hint": "关闭后，即使你正看着这个会话也会弹通知。",
				"settings.notifyTurnComplete.title": "回合结束时通知",
				"settings.notifyTurnComplete.hint": "agent 完成一轮回复时也弹一条（只在你不在前台时）。",
				"settings.stickyTurnComplete.title": "回合结束通知常驻",
				"settings.stickyTurnComplete.hint": "关闭后，这条通知会像系统自带的完成提示一样自动消失。",
				"settings.showTime.title": "显示通知时间",
				"settings.showTime.hint": "正文前加上通知弹出的本机时间（时:分:秒）。",
			},
			en: {
				"settings.title": "Notification settings",
				"settings.description": "Saved into the active profile's patch and applied immediately; no restart needed.",
				"settings.loading": "Reading configuration…",
				"settings.unavailable": "Configuration is unavailable: this DSH build does not serve settings forms.",
				"settings.readOnly": "This profile's configuration is read-only, so it cannot be changed here.",
				"settings.saving": "Saving…",
				"settings.saved": "Saved",
				"settings.saveFailed": "Saving failed: a higher configuration layer probably overrides this value.",
				"settings.sticky.title": "Keep pending notifications",
				"settings.sticky.hint": "A question, plan review, or permission request stays until you close it.",
				"settings.onlyWhenUnfocused.title": "Notify only while the window is unfocused",
				"settings.onlyWhenUnfocused.hint": "Turn this off to be notified even while you are looking at the Session.",
				"settings.notifyTurnComplete.title": "Notify when a turn finishes",
				"settings.notifyTurnComplete.hint": "Raise one more notification when the agent finishes a reply (unfocused window only).",
				"settings.stickyTurnComplete.title": "Keep finished-turn notifications",
				"settings.stickyTurnComplete.hint": "Off makes it dismiss itself like the shell's own completion toast.",
				"settings.showTime.title": "Show the notification time",
				"settings.showTime.hint": "Prefix the body with the local clock time (HH:MM:SS).",
			},
		};

		/** The switches the configuration page edits, in display order. */
		const SETTINGS_FIELDS = Object.freeze([
			"sticky",
			"onlyWhenUnfocused",
			"notifyTurnComplete",
			"stickyTurnComplete",
			"showTime",
		]);

		/** Layout of the configuration page; every color is a theme token. */
		const styles = Object.freeze({
			root: {
				display: "flex",
				flexDirection: "column",
				gap: "0",
			},
			header: {
				display: "flex",
				flexDirection: "column",
				gap: "4px",
				marginBottom: "4px",
			},
			heading: {
				margin: 0,
				color: "var(--dsw-alias-label-primary)",
				fontSize: "14px",
				fontWeight: 600,
			},
			intro: {
				margin: 0,
				color: "var(--dsw-alias-label-secondary)",
				fontSize: "12px",
				lineHeight: 1.5,
			},
			row: {
				display: "flex",
				alignItems: "center",
				justifyContent: "space-between",
				gap: "16px",
				padding: "10px 0",
				borderTop: "1px solid var(--dsw-alias-border-l1)",
			},
			text: {
				display: "flex",
				flexDirection: "column",
				gap: "2px",
				minWidth: 0,
			},
			title: {
				color: "var(--dsw-alias-label-primary)",
				fontSize: "13px",
				fontWeight: 500,
			},
			hint: {
				color: "var(--dsw-alias-label-secondary)",
				fontSize: "12px",
				lineHeight: 1.5,
			},
			track: {
				position: "relative",
				flex: "none",
				width: "36px",
				height: "20px",
				padding: 0,
				border: "none",
				borderRadius: "10px",
				transition: "background 120ms ease",
			},
			knob: {
				position: "absolute",
				top: "2px",
				width: "16px",
				height: "16px",
				borderRadius: "50%",
				background: "var(--dsw-alias-bg-base)",
				transition: "left 120ms ease",
			},
			footer: {
				minHeight: "18px",
				paddingTop: "8px",
				fontSize: "12px",
				lineHeight: 1.5,
			},
			note: {
				margin: 0,
				color: "var(--dsw-alias-label-secondary)",
				fontSize: "12px",
				lineHeight: 1.5,
			},
		});

		/**
		 * One `role="switch"` row: title, hint, and the toggle the page needs
		 * copied from the host's own switch rather than imported from a primitive.
		 * @param props - row copy, checked state, and the write callback.
		 * @returns the row element.
		 */
		function SettingsRow({ title, hint, checked, disabled, first, onChange }) {
			const h = React.createElement;
			const id = React.useId();
			return h("div", { style: first ? { ...styles.row, borderTop: "none" } : styles.row },
				h("div", { style: styles.text },
					h("span", { id, style: styles.title }, title),
					h("span", { style: styles.hint }, hint)),
				h("button", {
					type: "button",
					role: "switch",
					"aria-checked": checked ? "true" : "false",
					"aria-labelledby": id,
					disabled,
					onClick: () => onChange(!checked),
					style: {
						...styles.track,
						cursor: disabled ? "default" : "pointer",
						opacity: disabled ? 0.5 : 1,
						background: checked
							? "var(--dsw-alias-brand-primary)"
							: "var(--dsw-alias-state-idle-primary)",
					},
				}, h("span", { style: { ...styles.knob, left: checked ? "18px" : "2px" } })));
		}

		/**
		 * Build the component the Plugins page renders for this bundle.
		 *
		 * The page supplies no form for `plugins.bundle.config`, so the component
		 * reads the entry's own Settings form: its accepted value is every field's
		 * current value, and each toggle writes one atomic `set` and rolls its
		 * optimistic draft back when the Host refuses.
		 * @param form - this entry's Settings form (`ctx.configForms.get`).
		 * @param t - locale-bound translate function.
		 * @returns the page component.
		 */
		function createSettingsPage(form, t) {
			const h = React.createElement;
			return function InteractionNotifySettings() {
				const snapshot = React.useSyncExternalStore(
					(listener) => form.subscribe(listener),
					() => form.getSnapshot(),
				);
				const [overrides, setOverrides] = React.useState({});
				const [saving, setSaving] = React.useState(false);
				const [error, setError] = React.useState(null);
				const [saves, setSaves] = React.useState(0);

				// Drop an optimistic value once the accepted one catches up.
				React.useEffect(() => {
					setOverrides((previous) => {
						const keys = Object.keys(previous);
						if (keys.length === 0) return previous;
						const accepted = snapshot.value !== null && typeof snapshot.value === "object"
							? snapshot.value
							: {};
						const next = {};
						let changed = false;
						for (const key of keys) {
							if (accepted[key] === previous[key]) {
								changed = true;
								continue;
							}
							next[key] = previous[key];
						}
						return changed ? next : previous;
					});
				}, [snapshot]);

				// The confirmation line is transient.
				React.useEffect(() => {
					if (saves === 0) return undefined;
					const timer = setTimeout(() => setSaves(0), 2000);
					return () => clearTimeout(timer);
				}, [saves]);

				if (snapshot.status === "loading") {
					return h("p", { style: styles.note }, t("settings.loading"));
				}
				if (snapshot.status === "unavailable") {
					return h("p", { style: styles.note }, t("settings.unavailable"));
				}
				const accepted = snapshot.value !== null && typeof snapshot.value === "object"
					? snapshot.value
					: {};
				const value = { ...DEFAULTS, ...accepted, ...overrides };
				const disabled = !snapshot.writable || saving;
				const write = (field, next) => {
					setError(null);
					setSaves(0);
					setOverrides((previous) => ({ ...previous, [field]: next }));
					setSaving(true);
					const rollback = () => {
						setOverrides((previous) => {
							const copy = { ...previous };
							delete copy[field];
							return copy;
						});
					};
					form.set(field, next).then((ok) => {
						if (ok) setSaves((count) => count + 1);
						else {
							rollback();
							setError(t("settings.saveFailed"));
						}
					}).catch(() => {
						rollback();
						setError(t("settings.saveFailed"));
					}).finally(() => setSaving(false));
				};
				const status = error !== null
					? h("span", { style: { color: "var(--dsw-alias-state-error-primary)" } }, error)
					: saves > 0
						? h("span", { style: { color: "var(--dsw-alias-state-success-primary)" } }, t("settings.saved"))
						: saving
							? h("span", { style: { color: "var(--dsw-alias-label-secondary)" } }, t("settings.saving"))
							: snapshot.writable
								? null
								: h("span", { style: { color: "var(--dsw-alias-label-secondary)" } }, t("settings.readOnly"));
				return h("div", { style: styles.root },
					h("div", { style: styles.header },
						h("h4", { style: styles.heading }, t("settings.title")),
						h("p", { style: styles.intro }, t("settings.description"))),
					SETTINGS_FIELDS.map((field, index) => h(SettingsRow, {
						key: field,
						first: index === 0,
						title: t(`settings.${field}.title`),
						hint: t(`settings.${field}.hint`),
						checked: value[field] === true,
						disabled,
						onChange: (next) => write(field, next),
					})),
					h("div", { style: styles.footer, "aria-live": "polite" }, status));
			};
		}

		/**
		 * Client plugin body: one subscription over the UI status registry, plus the
		 * configuration page the Plugins page renders for this bundle once the
		 * Settings form service exposes the row.
		 * @param ctx - client root context.
		 */
		function apply(ctx) {
			if (ctx.locale) {
				ctx.effect(() => ctx.locale.register(NS, DICTIONARIES), "interaction-notify: dictionaries");
			}
			ctx.effect(() => watchStatus(ctx), "interaction-notify: session status");
			const t = typeof ctx.locale?.bind === "function" ? ctx.locale.bind(NS) : (key) => key;
			// Optional: without the Settings form service the notifications still run,
			// the bundle page simply shows no configuration section. `slots` is listed
			// again because a child context only resolves the services it declares.
			ctx.inject(["configForms", "slots"], (child) => {
				const form = child.configForms.get(NAMESPACE);
				configForm = form;
				child.effect(() => () => {
					if (configForm === form) configForm = null;
				}, "interaction-notify: live config");
				child.slots.inject("plugins.bundle.config", () => child.slots.register({
					name: "plugins.bundle.config",
					key: PACKAGE,
					locale: NS,
				}, createSettingsPage(form, t)));
			});
		}

		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	},
});
