/**
 * Host half of the question-notification plugin.
 *
 * The browser half decides when to raise a toast; this half only publishes the
 * row's config into every rendered Web index, because a Client plugin receives
 * no config of its own (boot entries carry id/url/rev/inject/external only).
 *
 * Config lives on this bundle's row (`config:` in `cordis.patch.yml`):
 *   sticky             — keep the interaction toast until the user closes it (default true)
 *   onlyWhenUnfocused  — stay silent while the app window has focus (default true)
 *   notifyTurnComplete — announce a finished turn when the window is unfocused (default true)
 *   stickyTurnComplete — keep the finished-turn toast until the user closes it (default false)
 */

/** Name of the page global the Client half reads. */
const CONFIG_GLOBAL = '__DSH_INTERACTION_NOTIFY_CONFIG__'

/** Config used for every field the row leaves out. */
const DEFAULTS = Object.freeze({
	sticky: true,
	onlyWhenUnfocused: true,
	notifyTurnComplete: true,
	stickyTurnComplete: false,
})

/**
 * Keep only the boolean fields this plugin understands, so a malformed row
 * cannot reach the browser as a non-boolean.
 * @param config - raw row config supplied by the Loader.
 * @returns the resolved config.
 */
function resolveConfig(config) {
	const source = config !== null && typeof config === 'object' ? config : {}
	const sticky = typeof source.sticky === 'boolean' ? source.sticky : DEFAULTS.sticky
	const onlyWhenUnfocused = typeof source.onlyWhenUnfocused === 'boolean'
		? source.onlyWhenUnfocused
		: DEFAULTS.onlyWhenUnfocused
	const notifyTurnComplete = typeof source.notifyTurnComplete === 'boolean'
		? source.notifyTurnComplete
		: DEFAULTS.notifyTurnComplete
	const stickyTurnComplete = typeof source.stickyTurnComplete === 'boolean'
		? source.stickyTurnComplete
		: DEFAULTS.stickyTurnComplete
	return { sticky, onlyWhenUnfocused, notifyTurnComplete, stickyTurnComplete }
}

/**
 * Publish the resolved config into each rendered index.
 * @param ctx - Host plugin context.
 * @param config - raw row config.
 */
export function apply(ctx, config) {
	const resolved = resolveConfig(config)
	ctx.inject(['webServer'], (webCtx) => {
		webCtx.effect(() => webCtx.on('webserver/index-inject', (table) => {
			table.push({ kind: 'global', name: CONFIG_GLOBAL, value: resolved })
		}), 'interaction-notify: config global')
	})
}
