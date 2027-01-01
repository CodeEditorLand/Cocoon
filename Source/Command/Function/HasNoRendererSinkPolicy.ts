/*
 * # Cocoon/Source/Command/Function/HasNoRendererSinkPolicy.ts: whether one route, preset or alias has no renderer relay sink.
 *
 * @module Command/Function/HasNoRendererSinkPolicy
 *
 * ## Contract
 *
 * - `HasNoRendererSinkPolicy(Route)` is true exactly when the generated
 *   `SurfaceDescriptor` projection carries a `Family=NoRendererSink` route or
 *   preset policy row derived from `Common::Surface::Policy::NoSink_Routes`.
 * - The route/preset row, not a runtime probe or hand list, is the single
 *   policy owner for a route without a renderer relay sink.
 *
 * ## Limits
 *
 * - Unknown route names return false; callers keep the runtime renderer relay
 *   attachment state as the fallback refusal condition.
 */

import NoRendererSinkRouteOf from "./NoRendererSinkRouteOf.js";

/** Whether the generated route/preset policy marks the route without a renderer relay sink. */
export default (Route: string): boolean =>
	NoRendererSinkRouteOf(Route) !== undefined;
