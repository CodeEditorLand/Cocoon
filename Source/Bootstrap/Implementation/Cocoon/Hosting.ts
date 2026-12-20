/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Hosting.ts: hosting variant selection.
 *
 * @module Bootstrap/Cocoon/Hosting
 *
 * ## Contract
 *
 * - `HostingPlan(Name?, Env?) -> { Name, Mode, Supported, Reason }`: runtime
 *   hosting selection from `Source/Configuration/Variants.ts`
 *   `HostingFor`/`HostingVariants`:
 *   - `CocoonInProcess` -> `InProcess` (supported; `Main.ts` imports the
 *     extension host in-process);
 *   - `CocoonChild` -> `Child` (supported; `RunChild` sets `_VSCODE_FILE_ROOT`
 *     and imports `extensionHostProcess.js`);
 *   - `ServerChild` -> `External` (supported; the vanilla server owns the
 *     extension-host child, Cocoon hosts nothing and reports it explicitly);
 *   - `None` -> `None` (supported; no extension host on the route);
 *   - `WebWorker`, `Wasm` and unknown names -> `Unsupported` (`Supported: false`
 *     retained rows with reason; `Main.ts` throws
 *     `Cocoon:Hosting:<Name>:Unsupported`).
 * - `MUST` keep `Wasm`/Grove retirement coordinated with the Grove owner: the
 *   row stays in `HostingVariants` as an explicit `Supported: false` mapping.
 *
 * ## Limits
 *
 * - Selection only; `Main.ts` performs the `InProcess`/`Child`/`External`/`None`
 *   actions and refuses `Unsupported` before any socket or import.
 * - `WebWorker` hosting is not implemented in Cocoon (explicit refusal); the
 *   row is retained for the route matrix.
 */

import { RouteFromEnv } from "../../../Configuration/Route.js";
import {
	HostingFor,
	HostingVariants,
} from "../../../Configuration/Variants.js";

/** Runtime hosting mode. */
export type HostingMode =
	| "InProcess"
	| "Child"
	| "External"
	| "None"
	| "Unsupported";

/** Resolved hosting plan for one run. */
export interface HostingSelection {
	readonly Name: string;
	readonly Mode: HostingMode;
	readonly Supported: boolean;
	readonly Reason: string;
}

/** Resolves the hosting plan for `Name` (default: the route hosting row). */
export function HostingPlan(
	Name?: string,

	Env: NodeJS.ProcessEnv = process.env,
): HostingSelection {
	const Resolved =
		Name ?? HostingFor(RouteFromEnv(), Env).Name;

	const Row = HostingVariants[Resolved];

	const Reason = Row?.Reason ?? `unknown hosting variant: ${Resolved}`;

	if (Resolved === "CocoonInProcess") {
		return { Mode: "InProcess", Name: Resolved, Reason, Supported: true };
	}

	if (Resolved === "CocoonChild") {
		return { Mode: "Child", Name: Resolved, Reason, Supported: true };
	}

	if (Resolved === "ServerChild") {
		return { Mode: "External", Name: Resolved, Reason, Supported: true };
	}

	if (Resolved === "None") {
		return { Mode: "None", Name: Resolved, Reason, Supported: true };
	}

	return { Mode: "Unsupported", Name: Resolved, Reason, Supported: false };
}
