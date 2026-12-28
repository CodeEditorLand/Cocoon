/**
 * # Cocoon/Source/Protocol/EditorFlow/State/Value/TabOperationKind.ts: TabOperationKind.
 *
 * @module Protocol/EditorFlow/State/Value/TabOperationKind
 */

/** Vanilla `TabModelOperationKind` values. */

const TabOperationKind = {

	Close: 1,

	Move: 3,

	Open: 0,

	Update: 2,
} as const;

export default TabOperationKind;
