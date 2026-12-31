/**
 * # Cocoon/Source/Protocol/Relay/Type/RelayHook.ts: hook signature consumed by RegisterMainContext.
 *
 * @module Protocol/Relay/Type/RelayHook
 */

import type RelayHook from "../../MainContext/Type/RelayHook.js";

/**
 * Hook signature consumed by `RegisterMainContext`. The source handler passes
 * the already-resolved generated ownership route so the transport does not
 * resolve or translate it a second time.
 */
type TypeRelayHookTypeType = RelayHook;

export type { TypeRelayHookTypeType as default };
