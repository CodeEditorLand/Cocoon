/**
 * # Cocoon/Source/Protocol/Reply/Function/ResolveReplyDisposition.ts: one ownership decision for answering, refusing, or forwarding a reply route.
 *
 * @module Protocol/Reply/Function/ResolveReplyDisposition
 *
 * ## Contract
 *
 * - `ResolveReplyDisposition(Route) -> "Answer" | "RefuseNoRenderer" | "ForwardMountain"`:
 *   - `ForwardMountain` exactly when the generated ownership contract gives
 *     the call to Mountain (`MountainForward=true`, including non-MainThread
 *     surfaces).
 *   - `RefuseNoRenderer` exactly when the row is stock-owned
 *     (`MountainForward=false`), requires a renderer reply
 *     (`StockReply="AwaitRenderer"`), and no ext-host renderer relay sink is
 *     attached. The stock renderer is the sole owner of that row and Mountain
 *     refuses all `MountainForward=false` rows, so the call is refused with a
 *     typed `NoRendererSink` error instead of forwarding into an unconditional
 *     refusal.
 *   - `Answer` otherwise: stock-owned rows with no renderer reply required
 *     (`StockReply="None"`) answer without Mountain, and an `AwaitRenderer`
 *     row with an attached renderer sink is answered through the raw relay.
 * - This module is the single decision owner shared by the source handler
 *   (`RegisterMainContext`) and the Relay transport (`CreateRelay`).
 */

import type { ReplyRoute } from "../Interface/ReplyRoute.js";

import IsRendererRelayAvailable from "./IsRendererRelayAvailable.js";

import { ResolveDescriptorReplyDisposition } from "../../Ownership/SurfaceDescriptorOwnership.js";

/** How Cocoon settles one resolved reply route without/with Mountain. */
export type ReplyDisposition =
	"Answer" | "RefuseNoRenderer" | "ForwardMountain";

/** Resolves the single ownership disposition for one reply route. */
export default (Route: ReplyRoute): ReplyDisposition => {
	return ResolveDescriptorReplyDisposition(
		Route.Body,
		IsRendererRelayAvailable(),
	);
};
