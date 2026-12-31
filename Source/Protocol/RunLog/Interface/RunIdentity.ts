/**
 * # Cocoon/Source/Protocol/RunLog/Interface/RunIdentity: one extension-host process identity Container row.
 *
 * @module Protocol/RunLog/Interface/RunIdentity
 */

import { CreateContainer } from "@codeeditorland/common/Target/Function/Container.js";

import type {
	Container,
	Kind,
	NoFacets,
} from "@codeeditorland/common/Target/Function/Container.js";

/** Typed body of one extension-host run identity Container row. */
export interface RunIdentityBody {
	readonly RunID: string;

	readonly StartedAt: string;

	readonly LocalTimestamp: string;

	readonly ProcessID: number;

	readonly ParentProcessID: number;
}

export interface RunIdentityKind extends Kind {
	readonly Body: RunIdentityBody;

	readonly Name: "RunIdentity";

	readonly Facets: NoFacets;
}

/** Identity of one extension-host run, derived from its start time and PID. */
type Type = Container<RunIdentityKind>;

/** Build one extension-host run identity Container row. */
export const CreateRunIdentityRow = (Body: RunIdentityBody): Type =>
	CreateContainer<RunIdentityKind>(`RunIdentity:${Body.RunID}`, Body);

export type { Type as default, Type as RunIdentity };
