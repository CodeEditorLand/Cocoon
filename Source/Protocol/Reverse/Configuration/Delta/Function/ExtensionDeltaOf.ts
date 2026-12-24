/**
 * # Cocoon/Source/Protocol/Reverse/Configuration/Delta/Function/ExtensionDeltaOf.ts: ExtensionDeltaOf.
 *
 * @module Protocol/Reverse/Configuration/Delta/Function/ExtensionDeltaOf
 */

import { NormalizeExtension } from "../../../../InitData.js";

import NormalizeIdentifier from "./NormalizeIdentifier.js";

/** Builds the vanilla `IExtensionDescriptionDelta` for `$deltaExtensions`. */

export default (Payload: any): any => {
	const ToAdd = (Array.isArray(Payload?.toAdd) ? Payload.toAdd : []).map(
		NormalizeExtension,
	);

	const ToRemove = (
		Array.isArray(Payload?.toRemove) ? Payload.toRemove : []
	).map(NormalizeExtension);

	const AddActivationEvents: Record<string, string[]> =
		Payload?.addActivationEvents &&
		typeof Payload.addActivationEvents === "object" &&
		!Array.isArray(Payload.addActivationEvents)
			? { ...Payload.addActivationEvents }
			: {};

	for (const Extension of ToAdd) {
		const Key = String(
			Extension?.identifier?._lower ?? Extension?.identifier?.value ?? "",
		).toLowerCase();

		if (Key && !Array.isArray(AddActivationEvents[Key])) {
			AddActivationEvents[Key] = Array.isArray(
				Extension?.activationEvents,
			)
				? Extension.activationEvents
				: [];
		}
	}

	const MyToAdd = Array.isArray(Payload?.myToAdd)
		? Payload.myToAdd.map(NormalizeIdentifier).filter(Boolean)
		: ToAdd.map((Extension: any) => Extension?.identifier).filter(Boolean);

	const MyToRemove = Array.isArray(Payload?.myToRemove)
		? Payload.myToRemove.map(NormalizeIdentifier).filter(Boolean)
		: ToRemove.map((Extension: any) => Extension?.identifier).filter(
				Boolean,
			);

	return {
		addActivationEvents: AddActivationEvents,

		myToAdd: MyToAdd,

		myToRemove: MyToRemove,

		toAdd: ToAdd,

		toRemove: ToRemove,

		versionId: Number.isFinite(Payload?.versionId) ? Payload.versionId : 0,
	};
};
