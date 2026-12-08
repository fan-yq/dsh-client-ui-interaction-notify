window.__ModuleLoader__.load({
	id: "dsh-client-ui-interaction-notify",
	factory: () => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

		/**
		 * Required services: `uiSession` publishes the pending-interaction registry
		 * (`sessionStatus`), the same card source the composer chain renders from;
		 * `sessions` identifies the Session the main view is currently showing, so a
		 * card that the user is already looking at stays quiet.
		 * The Session projection `userQuestions` is deliberately not used: under the
		 * default legacy `ask_user_question` schema it is always empty, because only
		 * the timed schema declares the `timeout` parameter the projection folds on.
		 */
		const inject = ["sessions", "uiSession"];

		/** Fallbacks for a page rendered without the Host half's config global. */
		const DEFAULTS = Object.freeze({ sticky: true, onlyWhenUnfocused: true });

		/**
		 * Resolved behavior of this page. The Host half publishes the bundle row's
		 * `config` into `__DSH_INTERACTION_NOTIFY_CONFIG__` on every index render.
		 * @returns the resolved config.
		 */
		function behavior() {
			const source = globalThis.__DSH_INTERACTION_NOTIFY_CONFIG__;
			const raw = source !== null && typeof source === "object" ? source : {};
			return {
				sticky: typeof raw.sticky === "boolean" ? raw.sticky : DEFAULTS.sticky,
				onlyWhenUnfocused: typeof raw.onlyWhenUnfocused === "boolean"
					? raw.onlyWhenUnfocused
					: DEFAULTS.onlyWhenUnfocused,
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
		 * @param pending - the pending-interaction value published for a session.
		 * @returns whether to raise a toast.
		 */
		function shouldNotify(ctx, pending) {
			if (!behavior().onlyWhenUnfocused) return true;
			if (awayFromWindow()) return true;
			const viewed = viewedSessionId(ctx);
			if (viewed === undefined) return true;
			return pending.sessionId !== viewed;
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
		 * Show one system toast for a pending interaction. The Notification object is
		 * retained in `live` until it closes: an unreferenced Notification can be
		 * collected before the shell ever displays it.
		 * @param ctx - client root context.
		 * @param pending - the pending-interaction value published for a session.
		 * @param key - card key that ties the toast to this card.
		 * @param live - toasts still on screen, so settling can close them.
		 */
		function notify(ctx, pending, key, live) {
			if (typeof Notification !== "function") return;
			if (Notification.permission !== "granted") return;
			if (live.has(key)) return;
			if (!shouldNotify(ctx, pending)) return;
			const config = behavior();
			try {
				const presentation = presentationOf(pending);
				// No `tag`: on this Electron/Windows pair a tagged notification is
				// dropped silently (constructed, never shown). `live` does the dedupe.
				const notification = new Notification(presentation.title, {
					body: presentation.body,
					requireInteraction: config.sticky,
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
		 * Watch the UI status registry: every Session publishes at most one pending
		 * interaction, which is the same card the composer chain renders. A card
		 * appearing raises one toast; a card that settles, is dismissed, or leaves
		 * the catalog retires its toast. The first pass only seeds the seen set, so
		 * reloading the page stays silent.
		 * @param ctx - client root context.
		 * @returns teardown that also closes every toast still on screen.
		 */
		function watchQuestions(ctx) {
			const status = ctx.uiSession.sessionStatus;
			const live = new Map();
			let seen = new Set();
			let primed = false;

			const scan = () => {
				let snapshot;
				try {
					snapshot = status.getSnapshot();
				} catch {
					return;
				}
				const current = new Map();
				for (const [sessionId, entry] of snapshot) {
					const pending = entry?.pendingInteraction;
					if (!pending || typeof pending !== "object") continue;
					if (typeof pending.kind !== "string" || !(pending.kind in TITLES)) continue;
					if (typeof pending.key !== "string") continue;
					current.set(pending.key, { sessionId, pending });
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
				for (const { pending, key } of fresh) notify(ctx, pending, key, live);
			};

			scan();
			const stop = status.subscribe(scan);
			return () => {
				stop();
				for (const notification of live.values()) {
					try {
						notification.close();
					} catch {
						// A shell that already dropped the toast needs no cleanup.
					}
				}
				live.clear();
			};
		}

		/**
		 * Client plugin body: one subscription over the UI status registry.
		 * @param ctx - client root context.
		 */
		function apply(ctx) {
			ctx.effect(() => watchQuestions(ctx), "interaction-notify: pending questions");
		}

		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	},
});
