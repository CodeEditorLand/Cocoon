/**
 * # Cocoon/Source/Protocol/Server/Function/Notification/EncodeNotification.ts: encodes `Vine.GenericNotification`.
 *
 * @module Protocol/Server/Function/Notification/EncodeNotification
 */

import { EncodeGenericNotification } from "@codeeditorland/wind/Target/Transport/Codec.js";

/** Encodes `Vine.GenericNotification`. */
export default (Method: string, Parameter: Buffer): Buffer => {

	return Buffer.from(EncodeGenericNotification({ Method, Parameter }));
};
