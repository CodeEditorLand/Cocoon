/**
 * # Cocoon/Source/Protocol/Relay/Interface/DecodedRequest.ts: decoded `Vine.GenericRequest`.
 *
 * @module Protocol/Relay/Interface/DecodedRequest
 */

/** Decoded `Vine.GenericRequest`. */
export default interface DecodedRequest {

	readonly RequestIdentifier: number;

	readonly Method: string;

	readonly Parameter: Buffer;
}
