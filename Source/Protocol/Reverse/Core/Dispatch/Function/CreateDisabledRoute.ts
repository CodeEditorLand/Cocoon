/**
 * # Cocoon/Source/Protocol/Reverse/Core/Dispatch/Function/CreateDisabledRoute.ts: CreateDisabledRoute.
 *
 * @module Protocol/Reverse/Core/Dispatch/Function/CreateDisabledRoute
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

/** One generated route row reduced to the identity a typed disabled route keeps. */

interface DisabledRow {
	readonly Key: string;

	readonly Kind: "Notification" | "Request";
}

/**
 * Creates the typed disabled route bound to a generated row that has neither a
 * hand handler nor a generated marshalling adapter. Dispatch refuses with
 * `Cocoon:Reverse:UnboundRoute:<Key>` instead of silently dropping the key; the
 * registry records the same row in `Unbound` for the coverage gate.
 */

export default (Row: DisabledRow): ReverseRoute => ({
	Kind: Row.Kind,

	Proxy: "",

	Shape: "",

	Run: () => {
		throw new gRPCError(
			gRPCStatus.Unimplemented,

			`Cocoon:Reverse:UnboundRoute:${Row.Key}`,
		);
	},
});
