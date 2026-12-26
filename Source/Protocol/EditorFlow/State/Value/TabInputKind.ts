/**
 * # Cocoon/Source/Protocol/EditorFlow/State/Value/TabInputKind.ts: TabInputKind.
 *
 * @module Protocol/EditorFlow/State/Value/TabInputKind
 */

/** Vanilla `TabInputKind` values. */

const TabInputKind = {

	ChatEditor: 10,

	CustomEditor: 6,

	InteractiveEditor: 9,

	MultiDiffEditor: 11,

	NotebookDiff: 5,

	NotebookInput: 4,

	TerminalEditor: 8,

	TextDiff: 2,

	TextInput: 1,

	TextMerge: 3,

	Unknown: 0,

	WebviewEditor: 7,
} as const;

export default TabInputKind;
