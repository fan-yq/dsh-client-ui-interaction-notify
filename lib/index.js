/**
 * Host half of the interaction-notification plugin.
 *
 * Two jobs:
 *
 * 1. Publish the row's config into every rendered Web index, because a Client
 *    plugin receives no config of its own (boot entries carry
 *    id/url/rev/inject/external only).
 * 2. Declare the same fields as a Schemastery `Config` whose fields are
 *    `.volatile()`, so the Settings service exposes this entry's form under
 *    the row id and the Plugins page can edit it in place. A volatile field
 *    updates its reference without restarting the plugin, and the write lands
 *    in the active profile's patch, which outlives bundle upgrades.
 *
 * Config lives on this bundle's row (`config:` in `cordis.patch.yml`):
 *   sticky             — keep the interaction toast until the user closes it (default true)
 *   onlyWhenUnfocused  — stay silent while the app window has focus (default true)
 *   notifyTurnComplete — announce a finished turn when the window is unfocused (default true)
 *   stickyTurnComplete — keep the finished-turn toast until the user closes it (default false)
 *   showTime           — prefix the toast body with the local clock time (default true)
 */

import z from '@deepseek-ai/schemastery'

/** Name of the page global the Client half reads. */
const CONFIG_GLOBAL = '__DSH_INTERACTION_NOTIFY_CONFIG__'

/** Config used for every field the row leaves out. */
const DEFAULTS = Object.freeze({
	sticky: true,
	onlyWhenUnfocused: true,
	notifyTurnComplete: true,
	stickyTurnComplete: false,
	showTime: true,
})

/**
 * The row's editable fields.
 *
 * Every field is volatile, which is what makes the entry appear in the
 * Settings form projection (`dsh-settings` skips entries without a volatile
 * field). The form writes a profile-patch override; the Loader then updates
 * these references in place, so {@link resolveConfig} always sees the value a
 * user just saved.
 */
export const Config = z.object({
	sticky: z.boolean().default(DEFAULTS.sticky)
		.description('Keep a pending-interaction notification until it is closed by hand.')
		.volatile(),
	onlyWhenUnfocused: z.boolean().default(DEFAULTS.onlyWhenUnfocused)
		.description('Stay silent while the app window has focus.')
		.volatile(),
	notifyTurnComplete: z.boolean().default(DEFAULTS.notifyTurnComplete)
		.description('Announce a finished turn when the window is unfocused.')
		.volatile(),
	stickyTurnComplete: z.boolean().default(DEFAULTS.stickyTurnComplete)
		.description('Keep the finished-turn notification until it is closed by hand.')
		.volatile(),
	showTime: z.boolean().default(DEFAULTS.showTime)
		.description('Prefix every notification body with the local clock time.')
		.volatile(),
})

/**
 * A volatile field parses to a stable reference read with `.get()`. Accept a
 * plain value too, so a page rendered before the field was volatile (or a
 * config object handed over without the schema) still resolves.
 * @param value - raw field value, possibly a volatile reference.
 * @returns the snapshot value, or undefined when the reference cannot be read.
 */
function unwrap(value) {
	if (value !== null && typeof value === 'object' && typeof value.get === 'function') {
		try {
			return value.get()
		} catch {
			return undefined
		}
	}
	return value
}

/**
 * Read one boolean field, falling back to its default.
 * @param value - raw field value, possibly a volatile reference.
 * @param fallback - default used when the field is absent or not a boolean.
 * @returns the resolved boolean.
 */
function readBoolean(value, fallback) {
	const resolved = unwrap(value)
	return typeof resolved === 'boolean' ? resolved : fallback
}

/**
 * Resolve the row's config. Called at inject time, not activation time, so a
 * field the user just edited through the Plugins page is read from its live
 * reference.
 * @param config - raw row config supplied by the Loader.
 * @returns the resolved config.
 */
function resolveConfig(config) {
	const source = config !== null && typeof config === 'object' ? config : {}
	return {
		sticky: readBoolean(source.sticky, DEFAULTS.sticky),
		onlyWhenUnfocused: readBoolean(source.onlyWhenUnfocused, DEFAULTS.onlyWhenUnfocused),
		notifyTurnComplete: readBoolean(source.notifyTurnComplete, DEFAULTS.notifyTurnComplete),
		stickyTurnComplete: readBoolean(source.stickyTurnComplete, DEFAULTS.stickyTurnComplete),
		showTime: readBoolean(source.showTime, DEFAULTS.showTime),
	}
}

/**
 * Publish the resolved config into each rendered index.
 * @param ctx - Host plugin context.
 * @param config - raw row config.
 */
export function apply(ctx, config) {
	ctx.inject(['webServer'], (webCtx) => {
		webCtx.effect(() => webCtx.on('webserver/index-inject', (table) => {
			table.push({ kind: 'global', name: CONFIG_GLOBAL, value: resolveConfig(config) })
		}), 'interaction-notify: config global')
	})
}
