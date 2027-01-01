/*
 * # Cocoon/Source/Command/Function/ResolveCommandRoutePolicy.ts: typed no-sink command route policy row for one command dispatch call.
 *
 * @module Command/Function/ResolveCommandRoutePolicy
 *
 * ## Contract
 *
 * - `ResolveCommandRoutePolicy(Surface, Method, Route, RouteName?)` returns one
 *   `CommandRoutePolicy` Container row (`Container<CommandRoutePolicyKind>`) for
 *   a command-dispatch MainThread call on one route:
 *   - `Disposition` is the single reply-routing decision owner
 *     (`ResolveReplyDisposition(Route, RouteName)`), which already consults the
 *     generated `Family=NoRendererSink` route/preset policy rows and the
 *     attached renderer relay sink.
 *   - `Policy` is `NoRendererSink` when the generated route/preset no-sink row
 *     exists, `Mountain` when the row forwards to Mountain, else
 *     `RendererRelay`.
 *   - `PolicyRow` and `TypeSignature` carry the generated no-sink row identity
 *     and route dimension summary (empty when the route has a renderer sink).
 *   - `Reason` is the stable typed reason: the
 *     `Cocoon:ReplyRouting:NoRendererSink:<surface>/<method>` refusal for
 *     `RefuseNoRenderer`, the same reason recorded in the MainContext ledger
 *     and carried in the typed `NoRendererSink` error details.
 * - `MUST` keep one decision owner: this row wraps the shared
 *   `ResolveReplyDisposition`; it never re-derives ownership or reply policy.
 *
 * ## Limits
 *
 * - Reads route policy rows and the shared disposition only; it does not
 *   execute commands or mutate reply state.
 */

import { CreateContainer } from "@codeeditorland/common/Target/Function/Container.js";

import type {
	Container,
	Kind,
	NoFacets,
} from "@codeeditorland/common/Target/Function/Container.js";

import RouteFromEnv from "../../Configuration/Route/Function/RouteFromEnv.js";

import ResolveReplyDisposition, {
	type ReplyDisposition,
} from "../../Protocol/Reply/Function/ResolveReplyDisposition.js";

import type { ReplyRoute } from "../../Protocol/Reply/Interface/ReplyRoute.js";

import NoRendererSinkRouteOf from "./NoRendererSinkRouteOf.js";

/** Policy source that decided one command route outcome. */
export type CommandRoutePolicySource = "NoRendererSink" | "RendererRelay" | "Mountain";

/** Typed body of one command route policy Container row. */
export interface CommandRoutePolicyBody {
	readonly Surface: string;

	readonly Method: string;

	readonly Route: string;

	readonly Disposition: ReplyDisposition;

	readonly Policy: CommandRoutePolicySource;

	readonly PolicyRow: string;

	readonly TypeSignature: string;

	readonly Reason: string;
}

export interface CommandRoutePolicyKind extends Kind {
	readonly Body: CommandRoutePolicyBody;

	readonly Name: "CommandRoutePolicy";

	readonly Facets: NoFacets;
}

/** One typed command route policy row for a command-dispatch MainThread call. */
export type CommandRoutePolicy = Container<CommandRoutePolicyKind>;

const ReasonOf = (
	Disposition: ReplyDisposition,

	Surface: string,

	Method: string,
): string => {
	const Key = `${Surface}/${Method}`;

	if (Disposition === "RefuseNoRenderer")
		return `Cocoon:ReplyRouting:NoRendererSink:${Key}`;

	if (Disposition === "ForwardMountain")
		return `Cocoon:ReplyRouting:ForwardMountain:${Key}`;

	return `Cocoon:ReplyRouting:Answer:${Key}`;
};

/** Builds the typed command route policy row from the shared disposition and generated route policy. */
export default (
	Surface: string,

	Method: string,

	Route: ReplyRoute,

	RouteName?: string,
): CommandRoutePolicy => {
	const Name = RouteName ?? RouteFromEnv().Route;

	const PolicyRow = NoRendererSinkRouteOf(Name);

	const Disposition = ResolveReplyDisposition(Route, Name);

	const Policy: CommandRoutePolicySource = PolicyRow
		? "NoRendererSink"
		: Disposition === "ForwardMountain"
			? "Mountain"
			: "RendererRelay";

	const Body: CommandRoutePolicyBody = {
		Disposition,

		Method,

		Policy,

		PolicyRow: PolicyRow?.NoticeID ?? "",

		Reason: ReasonOf(Disposition, Surface, Method),

		Route: Name,

		Surface,

		TypeSignature: PolicyRow?.Body.TypeSignature ?? "",
	};

	return CreateContainer<CommandRoutePolicyKind>(
		`CommandRoutePolicy:${Name}:${Surface}/${Method}`,

		Body,
	);
};
