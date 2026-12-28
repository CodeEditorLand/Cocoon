/**
 * # Cocoon/Source/Protocol/Relay/Interface/DecodedResponse.ts: decoded `Vine.GenericResponse`.
 *
 * @module Protocol/Relay/Interface/DecodedResponse
 */

/** Decoded `Vine.GenericResponse`. */
export default interface DecodedResponse {

	readonly RequestIdentifier: number;

	readonly Result: Buffer;

	readonly Error?: {
		readonly Code: number;

		readonly Message: string;

		readonly Data: Buffer;
	};
}
