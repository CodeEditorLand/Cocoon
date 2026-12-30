/**
 * # Cocoon/Source/Protocol/MainContext/Value/InheritedMethods.ts: authored Relay classification for inherited protocol methods omitted from the generated table.
 *
 * @module Protocol/MainContext/Value/InheritedMethods
 *
 * ## Contract
 *
 * - `InheritedMethods`: maps one `ExtHostRPC/<Shape>` surface to the methods it
 *   inherits from a base protocol interface whose generated
 *   `MainThreadProtocol.ts` rows were emitted only for the sibling shape.
 *   `Classify` classifies each
 *   listed method as `Relay` so `RegisterMainContext` forwards it to Mountain
 *   with the same wire name as the generated sibling row.
 * - `ExtHostRPC/MainThreadChatAgentsShape2`: `$handleAnchorResolve` and
 *   `$handleProgressChunk` are inherited from `IChatAgentProgressShape`; the
 *   upstream `ExtHostChatAgents2` proxy calls them through
 *   `MainThreadChatAgents2` (`ChatAgentResponseStream` progress stream and
 *   inline-reference anchor resolution). The generated table lists them only
 *   under `MainThreadChatSessionsShape`, so without this fallback they
 *   classify as `Discard`; both rows are stock-renderer-owned and raw-relayed
 *   to the stock `MainThreadChatAgents2` customer, which owns the progress
 *   stream and anchor resolution.
 * - `MUST` list only methods declared on the shape's TypeScript interface
 *   (directly or through `extends`) and handled by a Mountain MainThread
 *   protocol customer (stock renderer or Mountain).
 *
 * ## Limits
 *
 * - Remove an entry once `MainThreadProtocol.ts` regeneration emits the
 *   inherited rows; the generated row then supplies the same `Relay`
 *   classification.
 */

/** Inherited methods per generated surface that classify as `Relay`. */
const InheritedMethods: Record<string, string[]> = {
	"ExtHostRPC/MainThreadChatAgentsShape2": [
		"$handleAnchorResolve",

		"$handleProgressChunk",
	],
};

export default InheritedMethods;
