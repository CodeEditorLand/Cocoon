/**
 * # Cocoon/Source/Protocol/Reply/Function/CurrentExtHostRequest.ts: returns the ext-host request being dispatched.
 *
 * @module Protocol/Reply/Function/CurrentExtHostRequest
 */

import type { ExtHostRequestContext } from "../Interface/ExtHostRequestContext.js";

import ReplyState from "../Value/ReplyState.js";

/** Current request correlation, or undefined for a direct (non-RPC) handler call. */
export default (): ExtHostRequestContext | undefined => ReplyState.Current;
