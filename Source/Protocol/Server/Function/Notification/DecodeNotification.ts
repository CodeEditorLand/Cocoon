/**
 * # Cocoon/Source/Protocol/Server/Function/Notification/DecodeNotification.ts: decodes `Vine.GenericNotification`.
 *
 * @module Protocol/Server/Function/Notification/DecodeNotification
 */

import { DecodeGenericNotification } from "@codeeditorland/wind/Target/Transport/Codec.js";

import type DecodedNotification from "../../Interface/DecodedNotification.js";

/** Decodes `Vine.GenericNotification`. */
export default (Bytes: Buffer): DecodedNotification => {

	const Decoded = DecodeGenericNotification(Bytes);

	return {
		Method: Decoded.Method,

		Parameter: Buffer.from(Decoded.Parameter),
	};
};
