/**
 * # Cocoon/Source/Protocol/Relay/Type/RelayHook.ts: hook signature consumed by RegisterMainContext.
 *
 * @module Protocol/Relay/Type/RelayHook
 */

/** Hook signature consumed by `RegisterMainContext`. */
type Type = (Surface: string, Method: string, Arguments: any[]) => any;

export type { Type as default };
