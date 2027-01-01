/**
 * # Cocoon/Source/Protocol/Reply/Function/ResolveReplyDisposition.ts: one ownership decision for answering, refusing, or forwarding a reply route.
 *
 * @module Protocol/Reply/Function/ResolveReplyDisposition
 *
 * ## Contract
 *
 * - `ResolveReplyDisposition(Route, RouteName?) -> "Answer" | "RefuseNoRenderer" | "ForwardMountain"`:
 *   - `ForwardMountain` exactly when the generated ownership contract gives
 *     the call to Mountain (`MountainForward=true`, including non-MainThread
 *     surfaces).
 *   - `RefuseNoRenderer` exactly when the row is stock-owned
 *     (`MountainForward=false`), requires a renderer reply
 *     (`StockReply="AwaitRenderer"`, which includes generated
 *     `ReplyPolicy="RefuseNoRenderer"` rows), and either the generated
 *     route/preset policy row marks the route without a renderer relay sink
 *     (`Family=NoRendererSink`, `Common::Surface::Policy::NoSink_Routes`) or no
 *     ext-host renderer relay sink is attached. The stock renderer is the sole
 *     owner of that row and Mountain refuses all `MountainForward=false` rows,
 *     so the call is refused with a typed `NoRendererSink` error instead of
 *     forwarding into an unconditional refusal or silently no-op.
 *   - `Answer` otherwise: stock-owned rows with no renderer reply required
 *     (`StockReply="None"`) answer without Mountain, and an `AwaitRenderer`
 *     row with an attached renderer sink is answered through the raw relay.
 * - This module is the single decision owner shared by the source handler
 *   (`RegisterMainContext`), the Relay transport (`CreateRelay`) and the typed
 *   command route policy row (`Command/Function/ResolveCommandRoutePolicy`).
 */

import type { ReplyRoute } from "../Interface/ReplyRoute.js";

import RouteFromEnv from "../../../Configuration/Route/Function/RouteFromEnv.js";

import HasNoRendererSinkPolicy from "../../../Command/Function/HasNoRendererSinkPolicy.js";

import IsRendererRelayAvailable from "./IsRendererRelayAvailable.js";

import { ResolveDescriptorReplyDisposition } from "../../Ownership/SurfaceDescriptorOwnership.js";

/** How Cocoon settles one resolved reply route without/with Mountain. */
export type ReplyDisposition =
	"Answer" | "RefuseNoRenderer" | "ForwardMountain";

/** Resolves the single ownership disposition for one reply route. */
export default (Route: ReplyRoute, RouteName?: string): ReplyDisposition => {
	const Name = RouteName ?? RouteFromEnv().Route;

	return ResolveDescriptorReplyDisposition(
		Route.Body,
		IsRendererRelayAvailable() && !HasNoRendererSinkPolicy(Name),
	);
};
