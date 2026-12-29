/**
 * # Cocoon/Source/Protocol/Reverse/Activate/Function/ActivateExtensionIDOf.ts: ActivateExtensionIDOf.
 *
 * @module Protocol/Reverse/Activate/Function/ActivateExtensionIDOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

// ===== End URI openers ($canOpenUri / opener open requests) =====

// ===== Extension activation (`$activate`, append-only) =====
//
// Adds the request route for `ExtHostExtensionServiceShape.$activate`
// (`$activate(extensionId: ExtensionIdentifier, reason:
// ExtensionActivationReason): Promise<boolean>`, verified against the compiled
// `extHostExtensionService.js` and the Rest protocol facts
// (`Store::Contract::Proxy`/`Store::Contract::Schema` rows) `$activate` row).
// Mountain `ActivateExtension` sends this route with the real
// extension id so only that extension (and its dependencies) is activated,
// instead of fanning out `$activateByEvent` to every extension that shares an
// activation event. The boolean reply is forwarded to Mountain: `true` when the
// ext host knows the extension in its `myRegistry` and attempted activation,
// `false` when the ext host ignored an unknown id.
//
// Limits: activation failures inside the ext host are reported through the
// `$onExtensionActivationError` main-thread callback, not as a rejected
// `$activate` reply; Mountain records those separately. The first argument is
// sent as a string because `ExtensionIdentifier.toKey` accepts a string and
// `$activate` only passes it to registry lookups (`getExtensionDescription`).

/** Extracts the extension id from a `$activate` payload. */

export default (Payload: any): string => {
	let Raw: any = Payload;

	if (Array.isArray(Payload)) {
		Raw = Payload[0];
	} else if (Payload && typeof Payload === "object") {
		Raw = Payload.extensionId ?? Payload.id ?? Payload.extension;
	}

	const ID =
		typeof Raw === "string"
			? Raw
			: Raw && typeof Raw === "object"
				? (Raw.value ?? Raw.id)
				: undefined;

	if (typeof ID !== "string" || ID.trim().length === 0) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			"Cocoon:Reverse:MissingExtensionID:$activate",
		);
	}

	return ID;
};
