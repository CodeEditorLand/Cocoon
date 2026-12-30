/**
 * # Cocoon/Source/Protocol/MainContext/Function/ShapeOf.ts: normalizes a runtime name to a generated shape name.
 *
 * @module Protocol/MainContext/Function/ShapeOf
 */

/**
 * Generated shape name for one runtime `MainContext` key or generated shape.
 *
 * The compiled `extHost.protocol.js` keys are interface-free names
 * (`MainThreadCommands`, `MainThreadChatAgents2`, `MainThreadDialogs`), while
 * the generated `MainThreadProtocol.ts` table uses TypeScript interface names
 * (`MainThreadCommandsShape`, `MainThreadChatAgentsShape2`,
 * `MainThreadDiaglogsShape`). Normalize both spellings so runtime calls hit
 * the generated rows instead of classifying as `Discard`.
 */
export default (Name: string): string => {

	if (Name.endsWith("Shape") || /Shape\d+$/.test(Name)) return Name;

	// Upstream identifier typo: the runtime key is `MainThreadDialogs` while
	// the proxy identifier (and generated shape) spells it `Diaglogs`.
	if (Name === "MainThreadDialogs") return "MainThreadDiaglogsShape";

	const Trailing = /^(.*?)(\d+)$/.exec(Name);

	if (Trailing) return `${Trailing[1]}Shape${Trailing[2]}`;

	return `${Name}Shape`;
};
