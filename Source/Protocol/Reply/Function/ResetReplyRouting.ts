/**
 * # Cocoon/Source/Protocol/Reply/Function/ResetReplyRouting.ts: clears reply-routing state at an ext-host session boundary.
 *
 * @module Protocol/Reply/Function/ResetReplyRouting
 */

import type { Clock } from "@codeeditorland/common/Target/Function/Clock.js";

import { ErrorCode } from "@codeeditorland/common/Target/Function/ErrorTaxonomy/Constants.js";

import ReplyState from "../Value/ReplyState.js";

import { ClearSurfaceMeasurements } from "../../Ownership/SurfaceDescriptorOwnership.js";

import CreateReplyError from "./CreateReplyError.js";

/** Options injected at a session boundary (tests use a manual clock and short timeout). */
export interface ReplyRoutingOptions {
	readonly Clock?: Clock;

	readonly TimeoutMs?: number;
}

/**
 * Rejects every pending wait from the previous session generation, clears the
 * request-ID tracking, and bumps the generation so late frames cannot settle a
 * new session's requests.
 */
export default (Options: ReplyRoutingOptions = {}): void => {
	for (const Pending of [...ReplyState.Pending.values()]) {
		Pending.Cancel(
			CreateReplyError(
				ErrorCode.Unavailable,

				`Cocoon:ReplyRouting:SessionChanged:${Pending.Surface}/${Pending.Method}`,

				{
					Method: Pending.Method,

					RequestID: String(Pending.RequestID),

					Surface: Pending.Surface,
				},

				"Unavailable",
			),
		);
	}

	ReplyState.Pending.clear();

	ReplyState.Folded.clear();

	ReplyState.Forwarded.clear();

	ReplyState.Owned.clear();

	ReplyState.Current = undefined;

	ReplyState.Ownership.MountainForwardedCalls = 0;

	ReplyState.Ownership.NoRendererRefusals = 0;

	ClearSurfaceMeasurements();

	ReplyState.Ownership.RawRelayedFrames = 0;

	ReplyState.Ownership.StockShortCircuitedCalls = 0;

	ReplyState.Ownership.WithheldFrames = 0;

	ReplyState.Generation += 1;

	if (Options.Clock) ReplyState.Clock = Options.Clock;

	if (
		typeof Options.TimeoutMs === "number" &&
		Number.isFinite(Options.TimeoutMs) &&
		Options.TimeoutMs > 0
	) {
		ReplyState.TimeoutMs = Options.TimeoutMs;
	}
};
