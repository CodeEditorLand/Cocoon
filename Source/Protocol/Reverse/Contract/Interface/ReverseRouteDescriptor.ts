/**
 * # Cocoon/Source/Protocol/Reverse/Contract/Interface/ReverseRouteDescriptor.ts: ReverseRouteDescriptor.
 *
 * @module Protocol/Reverse/Contract/Interface/ReverseRouteDescriptor
 */

/** One reverse-route descriptor row projected from the generated SurfaceDescriptor lookup. */

export default interface ReverseRouteDescriptor {
	readonly NoticeID: string;

	readonly Key: string;

	readonly Kind: "Notification" | "Request";

	/** Generated SurfaceDescriptor kind (`ExternalProtocol` or `MainThreadProtocol`). */
	readonly SurfaceKind: "ExternalProtocol" | "MainThreadProtocol";

	/** Generated pattern (`RequestResponse` for requests, `Notification` for notifications). */
	readonly Pattern: "RequestResponse" | "Notification";

	readonly Shape: string;

	readonly Proxy: string;

	readonly Family: string;

	readonly HandlerID: string;

	readonly Source: string;

	/** Generated router lookup (`SurfaceRouteOf`). */
	readonly Router: string;

	/** Generated codec lookup (`SurfaceCodecOf`). */
	readonly Codec: string;

	/** Generated owner gate from the descriptor body. */
	readonly OwnerGate: string;

	/** Generated effect-policy lookup (`SurfaceEffectPolicyOf`). */
	readonly EffectPolicy: string;
}
