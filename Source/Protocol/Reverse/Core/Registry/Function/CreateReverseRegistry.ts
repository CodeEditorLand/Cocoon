/**
 * # Cocoon/Source/Protocol/Reverse/Core/Registry/Function/CreateReverseRegistry.ts: CreateReverseRegistry.
 *
 * @module Protocol/Reverse/Core/Registry/Function/CreateReverseRegistry
 */

import type ReverseRegistry from "../../../Contract/Interface/ReverseRegistry.js";

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

/** One generated reverse-route row, reduced to the fields dispatch needs. */

interface ReverseRegistryRow {

	readonly Key: string;

	readonly Kind: "Notification" | "Request";
}

/**
 * Derives the runtime dispatch tables from generated route rows and the hand
 * handler tables. Generated rows decide which keys and kinds are dispatchable;
 * the hand tables only supply the handler implementations (payload
 * normalization and dynamic selectors).
 */

export default (
	Rows: readonly ReverseRegistryRow[],

	HandNotifications: Readonly<Record<string, ReverseRoute>>,

	HandRequests: Readonly<Record<string, ReverseRoute>>,
): ReverseRegistry => {

	const Notifications: Record<string, ReverseRoute> = {};

	const Requests: Record<string, ReverseRoute> = {};

	for (const Row of Rows) {
		if (Row.Kind === "Notification") {
			const Route = HandNotifications[Row.Key];

			if (Route) Notifications[Row.Key] = Route;
		} else if (Row.Kind === "Request") {
			const Route = HandRequests[Row.Key];

			if (Route) Requests[Row.Key] = Route;
		}
	}

	return { Notifications, Requests };
};
