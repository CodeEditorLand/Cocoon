/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Tab/Function/NormalizeTabInput.ts: NormalizeTabInput.
 *
 * @module Protocol/EditorFlow/Normalize/Tab/Function/NormalizeTabInput
 */

import TabInputKind from "../../../State/Value/TabInputKind.js";

import NormalizeRequiredURI from "../../../../Reverse/Documents/Function/RequiredURIOf.js";

/** Normalizes one vanilla tab input DTO. */

export default (
	Input: any,

	FallbackURI: any,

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

					uri: NormalizeRequiredURI(Input.uri ?? FallbackURI, Method),
				};

			case TabInputKind.TextDiff:
				return {
					kind: TabInputKind.TextDiff,

					modified: NormalizeRequiredURI(Input.modified, Method),

					original: NormalizeRequiredURI(Input.original, Method),
				};

			case TabInputKind.TextMerge:
				return {
					base: NormalizeRequiredURI(Input.base, Method),

					input1: NormalizeRequiredURI(Input.input1, Method),

					input2: NormalizeRequiredURI(Input.input2, Method),

					kind: TabInputKind.TextMerge,

					result: NormalizeRequiredURI(Input.result, Method),
				};

			case TabInputKind.NotebookInput:
				return {
					kind: TabInputKind.NotebookInput,

					notebookType: String(Input.notebookType ?? ""),

					uri: NormalizeRequiredURI(Input.uri ?? FallbackURI, Method),
				};

			case TabInputKind.NotebookDiff:
				return {
					kind: TabInputKind.NotebookDiff,

					modified: NormalizeRequiredURI(Input.modified, Method),

					notebookType: String(Input.notebookType ?? ""),

					original: NormalizeRequiredURI(Input.original, Method),
				};

			case TabInputKind.CustomEditor:
				return {
					kind: TabInputKind.CustomEditor,

					uri: NormalizeRequiredURI(Input.uri ?? FallbackURI, Method),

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
					inputBoxUri: NormalizeRequiredURI(
						Input.inputBoxUri,

						Method,
					),

					kind: TabInputKind.InteractiveEditor,

					uri: NormalizeRequiredURI(Input.uri ?? FallbackURI, Method),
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

						modified: NormalizeRequiredURI(Each?.modified, Method),

						original: NormalizeRequiredURI(Each?.original, Method),
					})),

					kind: TabInputKind.MultiDiffEditor,
				};

			default:
				return { kind: TabInputKind.Unknown };
		}
	}

	if (FallbackURI) return { kind: TabInputKind.TextInput, uri: FallbackURI };

	return { kind: TabInputKind.Unknown };
};
