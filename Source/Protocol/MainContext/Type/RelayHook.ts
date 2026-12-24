/**
 * # Cocoon/Source/Protocol/MainContext/Type/RelayHook.ts: optional relay transport hook.
 *
 * @module Protocol/MainContext/Type/RelayHook
 */

/** Optional relay transport hook (`Relay` methods forward to Mountain/Vine). */
type Type = (Surface: string, Method: string, Arguments: any[]) => any;

export type { Type as default };
