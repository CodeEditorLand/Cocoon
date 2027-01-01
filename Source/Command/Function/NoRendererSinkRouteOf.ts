/*
 * # Cocoon/Source/Command/Function/NoRendererSinkRouteOf.ts: typed route no-sink policy row for one route, route preset or alias.
 *
 * @module Command/Function/NoRendererSinkRouteOf
 *
 * ## Contract
 *
 * - Consumes the Maintain-generated `Element/Wind/Source/Transport/Generated/SurfaceDescriptor.ts`
 *   rows emitted from `Common::Surface::Policy::NoSink_Routes`:
 *   `Kind=WorkbenchService`, `Pattern=Command`, `Shape=Capability`,
 *   `Family=NoRendererSink`, `Member=NoRendererSink:<Route>`,
 *   `Owner=StockRenderer`, `ReplyPolicy=RefuseNoRenderer`,
 *   `EffectPolicy=Disabled`, `Implementation=Disabled`, with the route
 *   dimensions in `TypeSignature`.
 * - `NoRendererSinkRouteRows` is every generated no-renderer-sink route policy
 *   row; `NoRendererSinkRouteOf(Route)` returns the typed policy row for one
 *   route, preset or alias name, or `undefined` when the route has a renderer
 *   relay sink (or the name is unknown).
 * - `NoRendererSinkRouteNameOf(Row)` extracts the route name from the
 *   `NoRendererSink:<Route>` member.
 *
 * ## Limits
 *
 * - Reads generated rows only; it keeps no route table of its own and does not
 *   probe runtime host availability.
 */

import {
	SurfaceDescriptorRows,
	type SurfaceDescriptor,
} from "@codeeditorland/wind/Target/Transport/Generated/SurfaceDescriptor.js";

/** Generated route/preset no-renderer-sink policy rows (`Common::Surface::Policy::NoSink_Routes`). */
export const NoRendererSinkRouteRows: readonly SurfaceDescriptor[] =
	SurfaceDescriptorRows.filter(
		(Row) =>
			Row.Body.Kind === "WorkbenchService" &&
			Row.Body.Pattern === "Command" &&
			Row.Body.Shape === "Capability" &&
			Row.Body.Family === "NoRendererSink",
	);

const MemberPrefix = "NoRendererSink:";

/** Route, preset or alias name of one generated no-sink policy row. */
export const NoRendererSinkRouteNameOf = (Row: SurfaceDescriptor): string =>
	Row.Body.Member.startsWith(MemberPrefix)
		? Row.Body.Member.slice(MemberPrefix.length)
		: Row.Body.Member;

const NoRendererSinkRoutes = new Map<string, SurfaceDescriptor>();

for (const Row of NoRendererSinkRouteRows) {
	NoRendererSinkRoutes.set(NoRendererSinkRouteNameOf(Row), Row);
}

/** Generated no-sink route policy row for one route, preset or alias name. */
export default (Route: string): SurfaceDescriptor | undefined =>
	NoRendererSinkRoutes.get(Route);
