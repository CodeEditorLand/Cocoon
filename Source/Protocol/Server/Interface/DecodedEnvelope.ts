/**
 * # Cocoon/Source/Protocol/Server/Interface/DecodedEnvelope.ts: decoded `Vine.Envelope`.
 *
 * @module Protocol/Server/Interface/DecodedEnvelope
 */

/** Decoded `Vine.Envelope` (raw nested message bytes per arm). */
export default interface DecodedEnvelope {

	readonly Notification?: Buffer;

	readonly Request?: Buffer;

	readonly Response?: Buffer;

	readonly Cancel?: Buffer;

	readonly ChannelID: number;
}
