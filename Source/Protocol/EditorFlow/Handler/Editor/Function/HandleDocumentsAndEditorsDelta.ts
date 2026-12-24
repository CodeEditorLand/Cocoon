/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Editor/Function/HandleDocumentsAndEditorsDelta.ts: HandleDocumentsAndEditorsDelta.
 *
 * @module Protocol/EditorFlow/Handler/Editor/Function/HandleDocumentsAndEditorsDelta
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import type ReverseState from "../../../../Reverse/Contract/Interface/ReverseState.js";

import ApplyDocumentsAndEditorsDelta from "../../../Editor/Function/ApplyDocumentsAndEditorsDelta.js";

import SendDocumentsDelta from "../../../Editor/Function/SendDocumentsDelta.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

/** Handles `$acceptModelAdded` / `$acceptDocumentsAndEditorsDelta`. */

export default (async (
	Payload: any,

	State: ReverseState,

	Method: string,): Promise<void> => {
	let Raw = Payload;

	if (Array.isArray(Raw) && Raw.length === 1) Raw = Raw[0];

	if (
		Raw &&
		typeof Raw === "object" &&
		!Array.isArray(Raw) &&
		Raw.delta &&
		typeof Raw.delta === "object" &&
		!Array.isArray(Raw.delta)
	) {
		Raw = Raw.delta;
	}

	if (!Raw || typeof Raw !== "object" || Array.isArray(Raw)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingDelta:${Method}`,
		);
	}

	const Flow = EditorFlowStateOf(State);

	const Delta = ApplyDocumentsAndEditorsDelta(State, Flow, Raw, Method);

	if (Delta) await SendDocumentsDelta(State, Delta);
});
