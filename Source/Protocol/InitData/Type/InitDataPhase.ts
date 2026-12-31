/**
 * # Cocoon/Source/Protocol/InitData/Type/InitDataPhase.ts: ordered phases of one init-data resolution.
 *
 * @module Protocol/InitData/Type/InitDataPhase
 */

/** Ordered phases of one init-data resolution. */
type TypeInitDataPhase =
	"InitDataBuilt" | "LanguageResolved" | "URISchemeResolved" | "Delivered";

export type { TypeInitDataPhase as default };
