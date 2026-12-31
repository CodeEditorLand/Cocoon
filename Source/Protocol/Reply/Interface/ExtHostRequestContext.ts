/**
 * # Cocoon/Source/Protocol/Reply/Interface/ExtHostRequestContext.ts: correlation context for the ext-host request being dispatched.
 *
 * @module Protocol/Reply/Interface/ExtHostRequestContext
 */

import { CreateContainer } from "@codeeditorland/common/Target/Function/Container.js";

import type {
	Container,
	Kind,
	NoFacets,
} from "@codeeditorland/common/Target/Function/Container.js";

/** Typed body of one ambient ext-host request correlation Container row. */
export interface ExtHostRequestContextBody {
	readonly RequestID: number;

	readonly Generation: number;

	readonly MessageType: number;

	readonly Method: string;

	readonly RPCID?: number;

	readonly Shape?: string;
}

export interface ExtHostRequestContextKind extends Kind {
	readonly Body: ExtHostRequestContextBody;

	readonly Name: "ExtHostRequestContext";

	readonly Facets: NoFacets;
}

/** Correlation context Container row for the ext-host RPC request currently being dispatched. */
export type ExtHostRequestContext = Container<ExtHostRequestContextKind>;

/** Build one ambient ext-host request correlation Container row. */
export const CreateExtHostRequestContext = (
	Body: ExtHostRequestContextBody,
): ExtHostRequestContext =>
	CreateContainer<ExtHostRequestContextKind>(
		`ExtHostRequestContext:${Body.RequestID}:${Body.Generation}`,

		Body,
	);
