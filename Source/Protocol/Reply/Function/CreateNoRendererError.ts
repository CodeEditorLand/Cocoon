/**
 * # Cocoon/Source/Protocol/Reply/Function/CreateNoRendererError.ts: typed refusal for a stock-owned renderer-reply row with no renderer sink.
 *
 * @module Protocol/Reply/Function/CreateNoRendererError
 *
 * ## Contract
 *
 * - `CreateNoRendererError(Surface, Method, Policy?)` creates the typed
 *   `common.transport.unavailable` refusal with the stable message
 *   `Cocoon:ReplyRouting:NoRendererSink:<surface>/<method>` and records the
 *   descriptor-keyed refusal measurement row.
 * - When the typed `CommandRoutePolicy` body is supplied, the error details
 *   carry the typed route provenance: `Route`, `Policy` (`NoRendererSink`,
 *   `RendererRelay` or `Mountain`), `Reason`, and the generated no-sink policy
 *   row identity `PolicyRow` when one exists.
 * - The refusal is a typed error, never a silent no-op or forwarded call.
 *
 * ## Limits
 *
 * - Pure error construction; it records the refusal measurement through the
 *   shared ownership owner and does not mutate reply routing state.
 */

import { ErrorCode } from "@codeeditorland/common/Target/Function/ErrorTaxonomy/Constants.js";

import type { CommandRoutePolicyBody } from "../../../Command/Function/ResolveCommandRoutePolicy.js";
import { RecordSurfaceRefusal } from "../../Ownership/SurfaceDescriptorOwnership.js";
import CreateReplyError, {
	type ReplyRoutingError,
} from "./CreateReplyError.js";

/** Creates the typed refusal for a stock-owned call with no renderer relay sink. */
export default (
	Surface: string,

	Method: string,

	Policy?: CommandRoutePolicyBody,
): ReplyRoutingError => {
	RecordSurfaceRefusal(Surface, Method);

	const Details: Record<string, string> = { Method, Surface };

	if (Policy !== undefined) {
		Details["Policy"] = Policy.Policy;

		Details["Reason"] = Policy.Reason;

		Details["Route"] = Policy.Route;

		if (Policy.PolicyRow !== "") Details["PolicyRow"] = Policy.PolicyRow;
	}

	return CreateReplyError(
		ErrorCode.Unavailable,

		`Cocoon:ReplyRouting:NoRendererSink:${Surface}/${Method}`,

		Details,

		"Unavailable",
	);
};
