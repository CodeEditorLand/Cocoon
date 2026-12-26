/**
 * # Cocoon/Source/Protocol/Drive/Function/ExtensionDelta.ts: computes the vanilla extension delta.
 *
 * @module Protocol/Drive/Function/ExtensionDelta
 */

import ExtensionKey from "./ExtensionKey.js";

/** Computes the vanilla `IExtensionDescriptionDelta` between two snapshots. */
export default (
	Previous: any,

	Next: any,
): {

	addActivationEvents: Record<string, string[]>;

	myToAdd: any[];

	myToRemove: any[];

	toAdd: any[];

	toRemove: any[];

	versionId: number;
} => {

	const PreviousAll: any[] = Previous?.allExtensions ?? [];

	const NextAll: any[] = Next?.allExtensions ?? [];

	const PreviousMy: any[] = Previous?.myExtensions ?? [];

	const NextMy: any[] = Next?.myExtensions ?? [];

	const PreviousIDs = new Set(PreviousAll.map(ExtensionKey));

	const NextIDs = new Set(NextAll.map(ExtensionKey));

	const PreviousMyIDs = new Set(PreviousMy.map(ExtensionKey));

	const NextMyIDs = new Set(NextMy.map(ExtensionKey));

	return {
		addActivationEvents: Next?.activationEvents ?? {},

		myToAdd: NextMy.filter(
			(Each) => !PreviousMyIDs.has(ExtensionKey(Each)),
		),

		myToRemove: PreviousMy.filter(
			(Each) => !NextMyIDs.has(ExtensionKey(Each)),
		),

		toAdd: NextAll.filter((Each) => !PreviousIDs.has(ExtensionKey(Each))),

		toRemove: PreviousAll.filter(
			(Each) => !NextIDs.has(ExtensionKey(Each)),
		),

		versionId: (Previous?.versionId ?? 0) + 1,
	};
};
