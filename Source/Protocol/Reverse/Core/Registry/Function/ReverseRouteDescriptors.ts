/**
 * # Cocoon/Source/Protocol/Reverse/Core/Registry/Function/ReverseRouteDescriptors.ts: ReverseRouteDescriptors.
 *
 * @module Protocol/Reverse/Core/Registry/Function/ReverseRouteDescriptors
 *
 * ## Contract
 *
 * - Projects one `ReverseRouteDescriptor` row per generated `ReverseRoutes` row from
 *   the generated `SurfaceDescriptor` lookups (`ExternalProtocol` rows
 *   `ExternalProtocol:Reverse/<Key>.<Kind>`): `Pattern` must be `RequestResponse`
 *   for requests and `Notification` for notifications; `Router`, `Codec`,
 *   `EffectPolicy` and the owner gate come from `SurfaceRouteOf`,
 *   `SurfaceCodecOf`, `SurfaceEffectPolicyOf` and the descriptor body `Guard`.
 * - `Duplicate` records a repeated `Kind|Key` descriptor row; `Missing` records a
 *   generated reverse row without its SurfaceDescriptor row; `Invalid` records a
 *   wrong kind/pattern or an empty generated lookup field.
 *
 * ## Limits
 *
 * - Descriptor projection only: handler binding and dispatch live in
 *   `CreateReverseHandlerRows` and `CreateReverseRegistry`; generated artifacts
 *   are produced by `Maintain Codegen Transport`/`Maintain Codegen Reverse`.
 */

import {
	SurfaceCodecOf,
	SurfaceEffectPolicyOf,
	SurfaceRouteOf,
	SurfaceRowOf,
} from "@codeeditorland/wind/Target/Transport/Generated/SurfaceDescriptor.js";

import { ReverseRoutes } from "../../../../Generated/ReverseRoutes.js";
import type ReverseRouteDescriptor from "../../../Contract/Interface/ReverseRouteDescriptor.js";

/** Canonical NoticeID of one reverse-route SurfaceDescriptor row. */

export const ReverseRouteDescriptorID = (
	Key: string,

	Kind: "Notification" | "Request",
): string => `ExternalProtocol:Reverse/${Key}.${Kind}`;

/** Projection diagnostics for the generated reverse-route descriptors. */

export const ReverseRouteDescriptorErrors: {
	readonly Duplicate: string[];

	readonly Missing: string[];

	readonly Invalid: string[];
} = { Duplicate: [], Invalid: [], Missing: [] };

const Descriptors = new Map<string, ReverseRouteDescriptor>();

for (const Row of ReverseRoutes) {
	const ID = `${Row.Kind}|${Row.Key}`;

	if (Descriptors.has(ID)) {
		ReverseRouteDescriptorErrors.Duplicate.push(ID);

		continue;
	}

	const NoticeID = ReverseRouteDescriptorID(Row.Key, Row.Kind);

	const Surface = SurfaceRowOf(NoticeID);

	if (Surface === undefined) {
		ReverseRouteDescriptorErrors.Missing.push(ID);

		continue;
	}

	const SurfaceKind = Surface.Body.Kind;

	if (
		SurfaceKind !== "ExternalProtocol" &&
		SurfaceKind !== "MainThreadProtocol"
	) {
		ReverseRouteDescriptorErrors.Invalid.push(`${ID}:kind=${SurfaceKind}`);

		continue;
	}

	const Expected =
		Row.Kind === "Request" ? "RequestResponse" : "Notification";

	if (
		Surface.Body.Pattern !== "RequestResponse" &&
		Surface.Body.Pattern !== "Notification"
	) {
		ReverseRouteDescriptorErrors.Invalid.push(
			`${ID}:pattern=${Surface.Body.Pattern}`,
		);

		continue;
	}

	if (Surface.Body.Pattern !== Expected) {
		ReverseRouteDescriptorErrors.Invalid.push(
			`${ID}:pattern=${Surface.Body.Pattern}!=${Expected}`,
		);

		continue;
	}

	const Router = SurfaceRouteOf(NoticeID);

	const Codec = SurfaceCodecOf(NoticeID);

	const EffectPolicy = SurfaceEffectPolicyOf(NoticeID);

	const OwnerGate = Surface.Body.Guard;

	if (
		!Router ||
		!Codec ||
		!EffectPolicy ||
		!OwnerGate ||
		!Row.Shape ||
		!Row.Proxy
	) {
		ReverseRouteDescriptorErrors.Invalid.push(`${ID}:lookup`);

		continue;
	}

	Descriptors.set(ID, {
		Codec,

		EffectPolicy,

		Family: Row.Family,

		HandlerID: Row.HandlerID,

		Key: Row.Key,

		Kind: Row.Kind,

		NoticeID,

		OwnerGate,

		Pattern: Surface.Body.Pattern,

		Proxy: Row.Proxy,

		Router,

		Shape: Row.Shape,

		Source: Row.Source,

		SurfaceKind,
	});
}

/** Generated reverse-route descriptors keyed by `Kind|Key`. */

export const ReverseRouteDescriptorTable: Readonly<
	Map<string, ReverseRouteDescriptor>
> = Descriptors;

/** Every generated reverse-route descriptor row. */

export const ReverseRouteDescriptorRows: readonly ReverseRouteDescriptor[] = [
	...Descriptors.values(),
];

export default Descriptors;
