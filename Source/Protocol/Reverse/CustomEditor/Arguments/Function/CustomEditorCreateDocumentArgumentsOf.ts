/**
 * # Cocoon/Source/Protocol/Reverse/CustomEditor/Arguments/Function/CustomEditorCreateDocumentArgumentsOf.ts: CustomEditorCreateDocumentArgumentsOf.
 *
 * @module Protocol/Reverse/CustomEditor/Arguments/Function/CustomEditorCreateDocumentArgumentsOf
 */

import CustomEditorResourceOf from "../../Function/CustomEditorResourceOf.js";

import CustomEditorViewTypeOf from "../../Function/CustomEditorViewTypeOf.js";

/** Extracts `$createCustomDocument` arguments. */

export default (
	Payload: any,

	Method: string,
): {

	Resource: any;

	ViewType: string;

	BackupID: string | undefined;

	UntitledDocumentData: any;
} => {

	if (!Array.isArray(Payload) && Array.isArray(Payload?.args)) {
		Payload = Payload.args;
	}

	const ResourceRaw = Array.isArray(Payload)

		? Payload[0]
		: (Payload?.resource ??
			Payload?.uri ??
			Payload?.document?.resource ??
			Payload?.identifier?.resource);

	const ViewTypeRaw = Array.isArray(Payload)

		? Payload[1]
		: (Payload?.viewType ??
			Payload?.document?.viewType ??
			Payload?.identifier?.viewType);

	const BackupIDRaw = Array.isArray(Payload)

		? Payload[2]
		: (Payload?.backupId ??
			Payload?.backupIdentifier ??
			Payload?.document?.backupId);

	const UntitledRaw = Array.isArray(Payload)

		? Payload[3]
		: (Payload?.untitledDocumentData ?? Payload?.untitledData);

	let UntitledDocumentData: any;

	if (UntitledRaw === undefined || UntitledRaw === null) {
		UntitledDocumentData = undefined;
	} else if (typeof UntitledRaw === "string" || Array.isArray(UntitledRaw)) {
		UntitledDocumentData = { buffer: UntitledRaw };
	} else if (typeof UntitledRaw === "object") {
		UntitledDocumentData =
			UntitledRaw.buffer !== undefined
				? UntitledRaw
				: { ...UntitledRaw, buffer: UntitledRaw.content };
	}

	return {
		BackupID:
			typeof BackupIDRaw === "string" && BackupIDRaw.length > 0
				? BackupIDRaw
				: undefined,

		Resource: CustomEditorResourceOf(ResourceRaw, Method),

		UntitledDocumentData,

		ViewType: CustomEditorViewTypeOf(ViewTypeRaw, Method),
	};
};
