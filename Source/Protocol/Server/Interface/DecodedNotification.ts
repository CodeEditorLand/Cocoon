/**
 * # Cocoon/Source/Protocol/Server/Interface/DecodedNotification.ts: decoded `Vine.GenericNotification`.
 *
 * @module Protocol/Server/Interface/DecodedNotification
 */

/** Decoded `Vine.GenericNotification`. */
export default interface DecodedNotification {

	readonly Method: string;

	readonly Parameter: Buffer;
}
