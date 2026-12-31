/**
 * # Cocoon/Source/Protocol/MainContext/Type/RelayHook.ts: optional relay transport hook.
 *
 * @module Protocol/MainContext/Type/RelayHook
 */

import type { ReplyRoute } from "../../Reply/Interface/ReplyRoute.js";

/**
 * Optional relay transport hook (`Relay` methods forward to Mountain/Vine).
 * The source handler passes the already-resolved generated ownership route so
 * the transport does not resolve or translate it a second time.
 */
type TypeRelayHookType = (
	Surface: string,

	Method: string,

	Arguments: any[],

	Route?: ReplyRoute,
) => any;

export type { TypeRelayHookType as default };
