/**
 * # Cocoon/Source/Protocol/Reverse/Core/Registry/Function/CreateReverseRegistry.ts: CreateReverseRegistry.
 *
 * @module Protocol/Reverse/Core/Registry/Function/CreateReverseRegistry
 *
 * ## Contract
 *
 * - Binds the generated descriptor rows to handler rows (`{ Descriptor, Route }`)
 *   and transparent generated adapters by `Kind|Key`; each generated descriptor
 *   row takes its descriptor-bound handler, else its generated adapter, else a
 *   typed disabled route recorded in `Unbound`.
 * - Negative controls are typed coverage rows: `DuplicateDescriptors` (two
 *   descriptors with one `Kind|Key`), `DuplicateHandlers` (two handler rows for
 *   one descriptor), `MissingDescriptors` (a hand key without a generated
 *   descriptor), `TargetMismatch` (the handler route's normalized target or its
 *   descriptor identity disagrees with the generated descriptor; dynamic
 *   selectors resolve through the generated policy targets) and `Undeclared`
 *   (a handler descriptor not in the generated row set).
 *
 * ## Limits
 *
 * - Pure derivation; no generated output and no runtime transport.
 */

import type ReverseHandlerRow from "../../../Contract/Interface/ReverseHandlerRow.js";
import type ReverseRegistry from "../../../Contract/Interface/ReverseRegistry.js";
import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";
import type ReverseRouteDescriptor from "../../../Contract/Interface/ReverseRouteDescriptor.js";
import CreateDisabledRoute from "../../Dispatch/Function/CreateDisabledRoute.js";
import ReverseRouteTargetOf from "./ReverseRouteTargetOf.js";

/** Derives the runtime dispatch tables from descriptor rows, adapters and descriptor-bound handler rows. */

export default (
	Descriptors: readonly ReverseRouteDescriptor[],

	GeneratedNotifications: Readonly<Record<string, ReverseRoute>>,

	GeneratedRequests: Readonly<Record<string, ReverseRoute>>,

	Handlers: readonly ReverseHandlerRow[],

	Errors: {
		readonly MissingDescriptors?: readonly string[];

		readonly TargetMismatch?: readonly string[];
	} = {},
): ReverseRegistry => {
	const Notifications: Record<string, ReverseRoute> = {};

	const Requests: Record<string, ReverseRoute> = {};

	const Unbound: string[] = [];

	const Undeclared: string[] = [];

	const DuplicateDescriptors: string[] = [];

	const DuplicateHandlers: string[] = [];

	const MissingDescriptors: string[] = [...(Errors.MissingDescriptors ?? [])];

	const TargetMismatch: string[] = [...(Errors.TargetMismatch ?? [])];

	const DescriptorByID = new Map<string, ReverseRouteDescriptor>();

	for (const Descriptor of Descriptors) {
		const ID = `${Descriptor.Kind}|${Descriptor.Key}`;

		if (DescriptorByID.has(ID)) {
			DuplicateDescriptors.push(ID);

			continue;
		}

		DescriptorByID.set(ID, Descriptor);
	}

	const HandlerByID = new Map<string, ReverseHandlerRow>();

	for (const Handler of Handlers) {
		const ID = `${Handler.Descriptor.Kind}|${Handler.Descriptor.Key}`;

		if (!DescriptorByID.has(ID)) {
			Undeclared.push(ID);

			continue;
		}

		if (HandlerByID.has(ID)) {
			DuplicateHandlers.push(ID);

			continue;
		}

		const Descriptor = DescriptorByID.get(ID)!;

		const Target = ReverseRouteTargetOf(Descriptor.Key, Handler.Route);

		if (
			Target.Kind !== Descriptor.Kind ||
			Target.Shape !== Descriptor.Shape ||
			Target.Proxy !== Descriptor.Proxy ||
			Handler.Descriptor.NoticeID !== Descriptor.NoticeID ||
			Handler.Descriptor.Kind !== Descriptor.Kind ||
			Handler.Descriptor.Shape !== Descriptor.Shape ||
			Handler.Descriptor.Proxy !== Descriptor.Proxy
		) {
			TargetMismatch.push(ID);

			continue;
		}

		HandlerByID.set(ID, Handler);
	}

	for (const [ID, Descriptor] of DescriptorByID) {
		const Route =
			HandlerByID.get(ID)?.Route ??
			(Descriptor.Kind === "Notification"
				? GeneratedNotifications[Descriptor.Key]
				: GeneratedRequests[Descriptor.Key]);

		const Table =
			Descriptor.Kind === "Notification" ? Notifications : Requests;

		if (Route) {
			Table[Descriptor.Key] = Route;

			continue;
		}

		Table[Descriptor.Key] = CreateDisabledRoute(Descriptor);

		Unbound.push(ID);
	}

	for (const List of [
		Unbound,

		Undeclared,

		DuplicateDescriptors,

		DuplicateHandlers,

		MissingDescriptors,

		TargetMismatch,
	]) {
		List.sort();
	}

	return {
		DuplicateDescriptors,

		DuplicateHandlers,

		MissingDescriptors,

		Notifications,

		Requests,

		TargetMismatch,

		Unbound,

		Undeclared,
	};
};
