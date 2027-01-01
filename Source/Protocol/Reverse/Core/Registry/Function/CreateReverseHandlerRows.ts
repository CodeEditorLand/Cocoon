/**
 * # Cocoon/Source/Protocol/Reverse/Core/Registry/Function/CreateReverseHandlerRows.ts: CreateReverseHandlerRows.
 *
 * @module Protocol/Reverse/Core/Registry/Function/CreateReverseHandlerRows
 *
 * ## Contract
 *
 * - Attaches each hand `ReverseRoute` to its generated descriptor row: the
 *   handler row is `{ Descriptor, Route }` and binds by `Kind|Key`; a hand key
 *   without a descriptor is recorded in `MissingDescriptors`, and a route whose
 *   normalized `Kind`/`Shape`/`Proxy` target (dynamic selectors resolved through
 *   the generated policy targets) disagrees with its descriptor is recorded in
 *   `TargetMismatch` and not bound.
 *
 * ## Limits
 *
 * - Pure projection over the hand table; no dispatch and no generated output.
 */

import type ReverseHandlerRow from "../../../Contract/Interface/ReverseHandlerRow.js";
import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";
import type ReverseRouteDescriptor from "../../../Contract/Interface/ReverseRouteDescriptor.js";
import ReverseRouteDescriptorTable from "./ReverseRouteDescriptors.js";
import ReverseRouteTargetOf from "./ReverseRouteTargetOf.js";

/** Builds descriptor-bound handler rows from one hand route table. */

export default (
	Kind: "Notification" | "Request",

	Handlers: Readonly<Record<string, ReverseRoute>>,

	Descriptors: Readonly<
		Map<string, ReverseRouteDescriptor>
	> = ReverseRouteDescriptorTable,
): {
	readonly Rows: readonly ReverseHandlerRow[];

	readonly MissingDescriptors: readonly string[];

	readonly TargetMismatch: readonly string[];
} => {
	const Rows: ReverseHandlerRow[] = [];

	const MissingDescriptors: string[] = [];

	const TargetMismatch: string[] = [];

	for (const [Key, Route] of Object.entries(Handlers)) {
		const Descriptor = Descriptors.get(`${Kind}|${Key}`);

		if (Descriptor === undefined) {
			MissingDescriptors.push(`${Kind}|${Key}`);

			continue;
		}

		const Target = ReverseRouteTargetOf(Key, Route);

		if (
			Target.Kind !== Descriptor.Kind ||
			Target.Shape !== Descriptor.Shape ||
			Target.Proxy !== Descriptor.Proxy
		) {
			TargetMismatch.push(`${Kind}|${Key}`);

			continue;
		}

		Rows.push({ Descriptor, Route });
	}

	return { MissingDescriptors, Rows, TargetMismatch };
};
