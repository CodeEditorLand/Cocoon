/**
 * # Cocoon/Source/Configuration/Variants/Function/TransportFor.ts: transport variant row for the route record.
 *
 * @module Configuration/Variants/Function/TransportFor
 *
 * ## Contract
 *
 * - `Fn(Record = RouteFromEnv(), Env = ReadEnvironment()) -> TransportRow`:
 *   `LAND_EXTHOST_TRANSPORT` when it trims to a declared transport variant;
 *   else `MessagePort` for a `WebWorker` host; else from the route transport
 *   (`Bridge` -> `Bridge`, `ServerWS` -> `InheritedSocket`,
 *   `TauriChannel`/`TauriIPC`/`TauriEvents` -> `Pipe`,
 *   `WsDirect`/`WebSocketDirect` -> `Stdio`).
 *
 * ## Limits
 *
 * - Returns the derived row only; it does not open a transport.
 */

import { ReadEnvironment } from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

import RouteFromEnv from "../../Route/Function/RouteFromEnv.js";
import type RouteRecord from "../../Route/Interface/RouteRecord.js";
import type TransportRow from "../Interface/TransportRow.js";
import TransportVariants from "../Value/TransportVariants.js";
import HostingOrTransport from "./HostingOrTransport.js";

/** Transport variant row for the route record. */
export default (
	Record: RouteRecord = RouteFromEnv(),

	Env: NodeJS.ProcessEnv = ReadEnvironment(),
): TransportRow => {
	const Explicit = Env["LAND_EXTHOST_TRANSPORT"]?.trim();

	if (Explicit && HostingOrTransport(Explicit)) {
		return TransportVariants[Explicit]!;
	}

	if (Record.ExtensionHost === "WebWorker") {
		return TransportVariants["MessagePort"]!;
	}

	switch (Record.Transport) {
		case "Bridge":
			return TransportVariants["Bridge"]!;

		case "ServerWS":
			return TransportVariants["InheritedSocket"]!;

		case "TauriChannel":
			return TransportVariants["Pipe"]!;

		case "WsDirect":
		case "WebSocketDirect":
			return TransportVariants["Stdio"]!;

		case "TauriIPC":
		case "TauriEvents":
		default:
			return TransportVariants["Pipe"]!;
	}
};
