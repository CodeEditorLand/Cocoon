/**
 * # Cocoon/Source/Protocol/Reply/Function/ShouldAnswerWithoutMountain.ts: one ownership decision for answering without the Mountain Relay transport.
 *
 * @module Protocol/Reply/Function/ShouldAnswerWithoutMountain
 *
 * ## Contract
 *
 * - `ShouldAnswerWithoutMountain(Route) -> boolean`: true exactly when the
 *   generated ownership contract gives the call to the stock renderer
 *   (`MountainForward=false`) and the stock renderer can answer it
 *   (`StockReply` is not `AwaitRenderer`, or an ext-host renderer relay sink is
 *   attached). The source handler and the Relay transport share this one
 *   decision so a stock-owned call never re-enters Mountain translation.
 * - A Mountain-owned row (`MountainForward=true`) or an `AwaitRenderer` row
 *   without a renderer sink returns false and keeps the Mountain fallback.
 */

import type { ReplyRoute } from "../Interface/ReplyRoute.js";

import IsRendererRelayAvailable from "./IsRendererRelayAvailable.js";

/** Whether the generated ownership contract lets Cocoon answer without the Mountain Relay. */
export default (Route: ReplyRoute): boolean =>
	!Route.MountainForward &&
	(Route.StockReply !== "AwaitRenderer" || IsRendererRelayAvailable());
