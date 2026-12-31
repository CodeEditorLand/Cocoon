/**
 * # Cocoon/Source/Protocol/Relay/Type/ShowTextDocumentResolver.ts: resolves the ext-host editor id for a document URI.
 *
 * @module Protocol/Relay/Type/ShowTextDocumentResolver
 */

/**
 * Resolves the ext-host editor id for a document URI after Mountain reported
 * that it opened the document. Registered by `Protocol/Reverse` from
 * `Protocol/EditorFlow`, so this module does not import the reverse state (or
 * the `Server` module that imports this one).
 */
type TypeShowTextDocumentResolver = (
	URI: unknown,

	Position: number,

	TimeoutMs?: number,
) => Promise<string | undefined>;

export type { TypeShowTextDocumentResolver as default };
