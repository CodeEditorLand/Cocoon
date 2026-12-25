/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Tab/Function/NormalizeTabInput.ts: NormalizeTabInput.
 *
 * @module Protocol/EditorFlow/Normalize/Tab/Function/NormalizeTabInput
 */

import TabInputKind from "../../../State/Value/TabInputKind.js";

import NormalizeRequiredUri from "../../Editor/Function/NormalizeRequiredUri.js";

/** Normalizes one vanilla tab input DTO. */

export default (
	Input: any,

	FallbackUri: any,

	Method: string,
): any => {
	if (
		Input &&
		typeof Input === "object" &&
		!Array.isArray(Input) &&
		typeof Input.kind === "number"
	) {
		switch (Input.kind) {
			case TabInputKind.TextInput:
				return {
					kind: TabInputKind.TextInput,

					uri: NormalizeRequiredUri(Input.uri ?? FallbackUri, Method),
				};

			case TabInputKind.TextDiff:
				return {
					kind: TabInputKind.TextDiff,

					modified: NormalizeRequiredUri(Input.modified, Method),

					original: NormalizeRequiredUri(Input.original, Method),
				};

			case TabInputKind.TextMerge:
				return {
					base: NormalizeRequiredUri(Input.base, Method),

					input1: NormalizeRequiredUri(Input.input1, Method),

					input2: NormalizeRequiredUri(Input.input2, Method),

					kind: TabInputKind.TextMerge,

					result: NormalizeRequiredUri(Input.result, Method),
				};

			case TabInputKind.NotebookInput:
				return {
					kind: TabInputKind.NotebookInput,

					notebookType: String(Input.notebookType ?? ""),

					uri: NormalizeRequiredUri(Input.uri ?? FallbackUri, Method),
				};

			case TabInputKind.NotebookDiff:
				return {
					kind: TabInputKind.NotebookDiff,

					modified: NormalizeRequiredUri(Input.modified, Method),

					notebookType: String(Input.notebookType ?? ""),

					original: NormalizeRequiredUri(Input.original, Method),
				};

			case TabInputKind.CustomEditor:
				return {
					kind: TabInputKind.CustomEditor,

					uri: NormalizeRequiredUri(Input.uri ?? FallbackUri, Method),

					viewType: String(Input.viewType ?? ""),
				};

			case TabInputKind.WebviewEditor:
				return {
					kind: TabInputKind.WebviewEditor,

					viewType: String(Input.viewType ?? ""),
				};

			case TabInputKind.TerminalEditor:
				return { kind: TabInputKind.TerminalEditor };

			case TabInputKind.InteractiveEditor:
				return {
					inputBoxUri: NormalizeRequiredUri(
						Input.inputBoxUri,

						Method,
					),

					kind: TabInputKind.InteractiveEditor,

					uri: NormalizeRequiredUri(Input.uri ?? FallbackUri, Method),
				};

			case TabInputKind.ChatEditor:
				return { kind: TabInputKind.ChatEditor };

			case TabInputKind.MultiDiffEditor:
				return {
					diffEditors: (Array.isArray(Input.diffEditors)
						? Input.diffEditors
						: []
					).map((Each: any) => ({
						kind: TabInputKind.TextDiff,

						modified: NormalizeRequiredUri(Each?.modified, Method),

						original: NormalizeRequiredUri(Each?.original, Method),
					})),

					kind: TabInputKind.MultiDiffEditor,
				};

			default:
				return { kind: TabInputKind.Unknown };
		}
	}

	if (FallbackUri) return { kind: TabInputKind.TextInput, uri: FallbackUri };

	return { kind: TabInputKind.Unknown };
};
