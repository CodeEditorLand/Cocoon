/**
 * # Cocoon/Source/Protocol/EditorFlow/State/Value/EditorTransitions.ts: EditorTransitions.
 *
 * @module Protocol/EditorFlow/State/Value/EditorTransitions
 */

import type EditorLifecyclePhase from "../../Contract/Type/EditorLifecyclePhase.js";

/** Allowed editor-phase transitions. */

const EditorTransitions: Record<EditorLifecyclePhase, EditorLifecyclePhase[]> =
	{

		Active: ["PropertiesChanged", "Active", "EditorDetached"],

		EditorAttached: ["Active", "PropertiesChanged", "EditorDetached"],

		EditorDetached: [],

		PropertiesChanged: ["Active", "PropertiesChanged", "EditorDetached"],
	};

export default EditorTransitions;
