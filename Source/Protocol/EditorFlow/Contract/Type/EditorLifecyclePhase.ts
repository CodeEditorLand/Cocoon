/**
 * # Cocoon/Source/Protocol/EditorFlow/Contract/Type/EditorLifecyclePhase.ts: EditorLifecyclePhase.
 *
 * @module Protocol/EditorFlow/Contract/Type/EditorLifecyclePhase
 */

/** Lifecycle phases of one mirrored editor. */

type Type =
	| "EditorAttached"
	| "Active"
	| "PropertiesChanged"
	| "EditorDetached";

export type { Type as default };
