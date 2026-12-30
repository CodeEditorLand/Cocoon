/**
 * # Cocoon/Source/Configuration/Variants/Function/HostingFor.ts: hosting variant row for the route record.
 *
 * @module Variants/Function/HostingFor
 */

import { ReadEnvironment } from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

import RouteFromEnv from "../../Route/Function/RouteFromEnv.js";

import type RouteRecord from "../../Route/Interface/RouteRecord.js";

import type HostingRow from "../Interface/HostingRow.js";

import HostingVariants from "../Value/HostingVariants.js";

/** Hosting variant row for the route record. */
export default (
	Record: RouteRecord = RouteFromEnv(),

	Env: NodeJS.ProcessEnv = ReadEnvironment(),
): HostingRow => {

	if (Env["LAND_EXTHOST_CHILD"] === "1")

		return HostingVariants["CocoonChild"]!;

	if (
		Record.Route === "R9" ||
		Record.Route === "R32" ||
		Record.Route === "InProcess"
	) {
		return HostingVariants["CocoonInProcess"]!;
	}

	switch (Record.ExtensionHost) {
		case "ServerNode":
			return HostingVariants["ServerChild"]!;

		case "WebWorker":
			return HostingVariants["WebWorker"]!;

		case "GroveWASM":
			return HostingVariants["WASM"]!;

		case "None":
			return HostingVariants["None"]!;

		case "CocoonNode":
		default:
			return HostingVariants["CocoonInProcess"]!;
	}
};
