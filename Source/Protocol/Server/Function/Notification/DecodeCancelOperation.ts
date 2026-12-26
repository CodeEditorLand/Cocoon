/**
 * # Cocoon/Source/Protocol/Server/Function/Notification/DecodeCancelOperation.ts: decodes `Vine.CancelOperationRequest`.
 *
 * @module Protocol/Server/Function/Notification/DecodeCancelOperation
 */

import { DecodeCancelOperation as DecodeCancelOperationBytes } from "@codeeditorland/wind/Target/Transport/Codec.js";

import type DecodedCancelOperation from "../../Interface/DecodedCancelOperation.js";

/** Decodes `Vine.CancelOperationRequest`. */
export default (Bytes: Buffer): DecodedCancelOperation => {

	return DecodeCancelOperationBytes(Bytes);
};
