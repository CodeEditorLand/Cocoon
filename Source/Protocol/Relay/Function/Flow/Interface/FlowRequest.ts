/**
 * # Cocoon/Source/Protocol/Relay/Function/Flow/Interface/FlowRequest: one Relay request travelling through the flow controller.
 *
 * @module Protocol/Relay/Function/Flow/Interface/FlowRequest
 */

import type * as http2 from "node:http2";

import type { Clock } from "@codeeditorland/common/Target/Function/Clock.js";

/** One Relay request as seen by the flow controller and the HTTP/2 sender. */
interface FlowRequest {

	Surface: string;

	Method: string;

	WireMethod: string;

	/** Positional/normalised parameters after tail-coalescing. */
	Parameters: any;

	/** `JSON.stringify(Parameters)`, computed once when the attempt starts. */
	ParamText: string;

	Arguments: any[];

	Token: string | undefined;

	Timeout: number;

	URL: string;

	Options: http2.SecureClientSessionOptions | undefined;

	/** Clock that schedules this request's timeout; defaults to `SystemClock`. */
	Clock?: Clock;
}

export default FlowRequest;
