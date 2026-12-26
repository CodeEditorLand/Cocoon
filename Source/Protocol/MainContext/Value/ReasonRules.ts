/**
 * # Cocoon/Source/Protocol/MainContext/Value/ReasonRules.ts: reason prefixes for non-native classifications.
 *
 * @module Protocol/MainContext/Value/ReasonRules
 */

/** Reason prefixes for non-native classifications. */
export default {

	Discard: "Cocoon:MainContext:Discard:",

	Relay: "Cocoon:MainContext:Relay:",

	RelayFailed: "Cocoon:MainContext:Relay:Failed:",

	RelayPassthrough: "Cocoon:MainContext:Relay:Passthrough:",

	Unknown: "Cocoon:MainContext:Unknown:",

	Upstream: "Cocoon:MainContext:Upstream:",
} as const;
