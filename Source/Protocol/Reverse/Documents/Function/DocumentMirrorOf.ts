/**
 * # Cocoon/Source/Protocol/Reverse/Documents/Function/DocumentMirrorOf.ts: DocumentMirrorOf.
 *
 * @module Protocol/Reverse/Documents/Function/DocumentMirrorOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import DocumentKeyOf from "./DocumentKeyOf.js";

/** Resolves the mirrored document for a metadata notification. */

export default (
	State: ReverseState,

	Uri: any,

	Method: string,
): any => {

	const Mirror = State.EditorFlow?.Documents.get(DocumentKeyOf(Uri));

	if (!Mirror) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:UnknownDocument:${Method}`,
		);
	}

	return Mirror;
};
