/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Tab/Function/NormalizeTabOperationKind.ts: NormalizeTabOperationKind.
 *
 * @module Protocol/EditorFlow/Normalize/Tab/Function/NormalizeTabOperationKind
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import TabOperationKind from "../../../State/Value/TabOperationKind.js";

/** Normalizes a tab-operation kind (number or string). */

export default (Value: any, Method: string): number => {

	if (
		typeof Value === "number" &&
		Number.isFinite(Value) &&
		Value >= 0 &&
		Value <= 3
	) {
		return Math.floor(Value);
	}

	if (typeof Value === "string") {
		const Text = Value.toUpperCase();

		if (Text === "TAB_OPEN" || Text === "OPEN")

			return TabOperationKind.Open;

		if (Text === "TAB_CLOSE" || Text === "CLOSE") {
			return TabOperationKind.Close;
		}

		if (Text === "TAB_UPDATE" || Text === "UPDATE") {
			return TabOperationKind.Update;
		}

		if (Text === "TAB_MOVE" || Text === "MOVE")

			return TabOperationKind.Move;
	}

	throw new gRPCError(
		gRPCStatus.InvalidArgument,

		`Cocoon:Reverse:InvalidTabOperation:${Method}:kind`,
	);
};
