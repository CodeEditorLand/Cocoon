/**
 * # Cocoon/Source/Protocol/Reverse/Core/Registry/Function/CreateReverseRegistry.ts: CreateReverseRegistry.
 *
 * @module Protocol/Reverse/Core/Registry/Function/CreateReverseRegistry
 */

import type ReverseRegistry from "../../../Contract/Interface/ReverseRegistry.js";

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import CreateDisabledRoute from "../../Dispatch/Function/CreateDisabledRoute.js";

/** One generated reverse-route row, reduced to the fields dispatch needs. */

interface ReverseRegistryRow {
	readonly Key: string;

	readonly Kind: "Notification" | "Request";
}

/**
 * Derives the runtime dispatch tables from the generated route rows, the
 * generated marshalling adapters and the hand handler tables. Generated rows
 * own the dispatchable key/kind surface: each row binds its hand route, else
 * its generated adapter, else a typed disabled route recorded in `Unbound`.
 * Hand routes without a matching generated row are recorded in `Undeclared`
 * and are not dispatchable.
 */

export default (
	Rows: readonly ReverseRegistryRow[],

	GeneratedNotifications: Readonly<Record<string, ReverseRoute>>,

	GeneratedRequests: Readonly<Record<string, ReverseRoute>>,

	HandNotifications: Readonly<Record<string, ReverseRoute>>,

	HandRequests: Readonly<Record<string, ReverseRoute>>,
): ReverseRegistry => {
	const Notifications: Record<string, ReverseRoute> = {};

	const Requests: Record<string, ReverseRoute> = {};

	const Unbound: string[] = [];

	const Undeclared: string[] = [];

	const Declared = new Set<string>();

	for (const Row of Rows) {
		Declared.add(`${Row.Kind}|${Row.Key}`);

		const Hand =
			Row.Kind === "Notification"
				? HandNotifications[Row.Key]
				: HandRequests[Row.Key];

		const Generated =
			Row.Kind === "Notification"
				? GeneratedNotifications[Row.Key]
				: GeneratedRequests[Row.Key];

		const Route = Hand ?? Generated;

		const Table =
			Row.Kind === "Notification" ? Notifications : Requests;

		if (Route) {
			Table[Row.Key] = Route;

			continue;
		}

		Table[Row.Key] = CreateDisabledRoute(Row);

		Unbound.push(`${Row.Kind}|${Row.Key}`);
	}

	for (const Key of Object.keys(HandNotifications)) {
		if (!Declared.has(`Notification|${Key}`)) {
			Undeclared.push(`Notification|${Key}`);
		}
	}

	for (const Key of Object.keys(HandRequests)) {
		if (!Declared.has(`Request|${Key}`)) {
			Undeclared.push(`Request|${Key}`);
		}
	}

	Unbound.sort();

	Undeclared.sort();

	return { Notifications, Requests, Unbound, Undeclared };
};
