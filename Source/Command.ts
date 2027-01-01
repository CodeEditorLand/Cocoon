/*
 * # Cocoon/Source/Command.ts: typed no-sink command route policy barrel.
 *
 * @module Command
 *
 * ## Contract
 *
 * - `NoRendererSinkRouteOf` / `HasNoRendererSinkPolicy`: typed route, preset
 *   and alias no-renderer-sink policy rows consumed from the generated
 *   `SurfaceDescriptor` projection (`Common::Surface::Policy::NoSink_Routes`).
 * - `ResolveCommandRoutePolicy`: typed command route policy Container row
 *   wrapping the single reply-routing disposition owner.
 * - The implementation lives in `Command/`; this module is the category barrel
 *   re-exporting the typed row, readers and functions.
 */

export { default as HasNoRendererSinkPolicy } from "./Command/Function/HasNoRendererSinkPolicy.js";

export {
	default as NoRendererSinkRouteOf,
	NoRendererSinkRouteNameOf,
	NoRendererSinkRouteRows,
} from "./Command/Function/NoRendererSinkRouteOf.js";

export { default as ResolveCommandRoutePolicy } from "./Command/Function/ResolveCommandRoutePolicy.js";

export type {
	CommandRoutePolicy,
	CommandRoutePolicyBody,
	CommandRoutePolicyKind,
	CommandRoutePolicySource,
} from "./Command/Function/ResolveCommandRoutePolicy.js";
