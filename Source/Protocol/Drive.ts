/**
 * # Cocoon/Source/Protocol/Drive.ts: ExtHostContext drive-call boundary.
 *
 * @module Protocol/Drive
 *
 * ## Contract
 *
 * - `DriveCalls`: the five declared `ExtHost*Shape` calls `Drive` makes on the
 *   hosted extension host (`$initializeWorkspace`, `$initializeConfiguration`,
 *   `$acceptConfigurationChanged`, `$startExtensionHost`, `$activateByEvent`),
 *   keyed by exact Water surface name and `$method`; `Test/MainContext.test.ts`
 *   proves each exists in Water `Target/Protocol.json` `shapeMethods`.
 * - `DeltaCalls`: the one declared snapshot-delta call (`$deltaExtensions`) used
 *   by `ApplyExtensionDelta`; tiled alongside `DriveCalls`.
 * - `ConfigurationData() -> object`: vanilla configuration data shape
 *   (`defaults`/`policy`/`application`/`userLocal`/`userRemote`/`workspace`/
 *   `folders`/`configurationScopes`).
 * - `Drive(RPC, ExtHostContext, InitData, Delay?) -> Promise<void>`: waits
 *   `Delay` ms (default `LAND_DRIVE_DELAY_MS` or 300), gets the
 *   `ExtHostWorkspace`, `ExtHostConfiguration` and `ExtHostExtensionService`
 *   proxies, initializes an empty workspace (`null`) and empty configuration
 *   scopes, sends the initial `$acceptConfigurationChanged(Data, { keys: [],
 *   overrides: [] })` so the vanilla configuration contract is exercised, starts
 *   the extension host with `InitData.extensions`, and activates
 *   `LAND_ACTIVATE_EVENT` (default `*`) with kind `0` when non-empty.
 * - `ExtensionDelta(Previous, Next) -> object`: vanilla
 *   `IExtensionDescriptionDelta` (`toAdd`/`toRemove`/`addActivationEvents`/
 *   `myToAdd`/`myToRemove`, incrementing `versionId`) keyed by extension id.
 * - `ApplyExtensionDelta(RPC, ExtHostContext, Previous, Next) -> Promise<void>`:
 *   calls `$deltaExtensions` with `ExtensionDelta`.
 * - `ConfigurationInspect(Key, Data?) -> object`: vanilla configuration
 *   inspect shape `{ value, defaultValue, userValue, workspaceValue,
 *   workspaceFolderValue, memoryValue }` resolved from `ConfigurationData`
 *   (`contents[Key]`, precedence memory > workspaceFolder > workspace > user >
 *   default).
 * - `ApplyConfigurationChange(RPC, ExtHostContext, Data?, Change?) -> Promise<void>`:
 *   sends `$acceptConfigurationChanged` for runtime configuration updates
 *   (defaults to `ConfigurationData()` + `EmptyConfigurationChange`).
 * - `Drive` applies `LAND_EXTENSION_DELTA_FILE` (JSON snapshot) after
 *   activation through `ApplyExtensionDelta` when the file exists.
 * - `MUST` call only methods declared in `DriveCalls`/`DeltaCalls`; no other
 *   proxy method.
 *
 * ## Limits
 *
 * - Initializes an empty workspace and configuration; it does not forward real
 *   workspace folders or settings yet (updates use `ApplyExtensionDelta` /
 *   `$acceptConfigurationChanged` with the same data shape).
 * - Activation kind is fixed at `0`; `autoStart` stays `false` in `InitData`.
 * - `Delay` is a fixed wait for the ext host to attach its RPC proxy; no
 *   readiness handshake beyond the `Initialized` message.
 */

import { readFileSync } from "node:fs";

/** Declared `ExtHost*Shape` methods Cocoon drives. */
export const DriveCalls: ReadonlyArray<{

	readonly Shape: string;

	readonly Method: string;
}> = [
	{ Method: "$initializeWorkspace", Shape: "ExtHostWorkspaceShape" },

	{ Method: "$initializeConfiguration", Shape: "ExtHostConfigurationShape" },

	{

		Method: "$acceptConfigurationChanged",

		Shape: "ExtHostConfigurationShape",
	},

	{ Method: "$startExtensionHost", Shape: "ExtHostExtensionServiceShape" },

	{ Method: "$activateByEvent", Shape: "ExtHostExtensionServiceShape" },
];

/** Declared snapshot-delta call used by `ApplyExtensionDelta`. */
export const DeltaCalls: ReadonlyArray<{

	readonly Shape: string;

	readonly Method: string;
}> = [{ Method: "$deltaExtensions", Shape: "ExtHostExtensionServiceShape" }];

/** Vanilla configuration data shape sent to the extension host. */
export function ConfigurationData(): Record<string, unknown> {

	const Empty = { contents: {}, keys: [], overrides: [] };

	return {
		application: Empty,

		configurationScopes: [],

		defaults: Empty,

		folders: [],

		policy: Empty,

		userLocal: Empty,

		userRemote: Empty,

		workspace: Empty,
	};
}

/** Vanilla `configuration:inspect` shape for one key. */
export function ConfigurationInspect(
	Key: string,

	Data: Record<string, any> = ConfigurationData(),
): {

	value: unknown;

	defaultValue: unknown;

	userValue: unknown;

	workspaceValue: unknown;

	workspaceFolderValue: unknown;

	memoryValue: unknown;
} {

	const Read = (Section: string): unknown => Data?.[Section]?.contents?.[Key];

	const defaultValue = Read("defaults");

	const userValue = Read("userLocal");

	const workspaceValue = Read("workspace");

	const workspaceFolderValue = Read("workspaceFolder");

	const memoryValue = Read("memory");

	const value =
		memoryValue ??
		workspaceFolderValue ??
		workspaceValue ??
		userValue ??
		defaultValue;

	return {
		defaultValue,

		memoryValue,

		userValue,

		value,

		workspaceFolderValue,

		workspaceValue,
	};
}

/** Empty configuration change payload for the initial accept call. */
export const EmptyConfigurationChange = { keys: [], overrides: [] };

/** Key used to compare extension descriptions across snapshots. */
function ExtensionKey(Extension: any): string {

	return String(
		Extension?.identifier?.id ??
			Extension?.id ??
			Extension?.name ??
			Extension?.value ??
			JSON.stringify(Extension),
	);
}

/** Computes the vanilla `IExtensionDescriptionDelta` between two snapshots. */
export function ExtensionDelta(
	Previous: any,

	Next: any,
): {

	addActivationEvents: Record<string, string[]>;

	myToAdd: any[];

	myToRemove: any[];

	toAdd: any[];

	toRemove: any[];

	versionId: number;
} {

	const PreviousAll: any[] = Previous?.allExtensions ?? [];

	const NextAll: any[] = Next?.allExtensions ?? [];

	const PreviousMy: any[] = Previous?.myExtensions ?? [];

	const NextMy: any[] = Next?.myExtensions ?? [];

	const PreviousIds = new Set(PreviousAll.map(ExtensionKey));

	const NextIds = new Set(NextAll.map(ExtensionKey));

	const PreviousMyIds = new Set(PreviousMy.map(ExtensionKey));

	const NextMyIds = new Set(NextMy.map(ExtensionKey));

	return {
		addActivationEvents: Next?.activationEvents ?? {},

		myToAdd: NextMy.filter(
			(Each) => !PreviousMyIds.has(ExtensionKey(Each)),
		),

		myToRemove: PreviousMy.filter(
			(Each) => !NextMyIds.has(ExtensionKey(Each)),
		),

		toAdd: NextAll.filter((Each) => !PreviousIds.has(ExtensionKey(Each))),

		toRemove: PreviousAll.filter(
			(Each) => !NextIds.has(ExtensionKey(Each)),
		),

		versionId: (Previous?.versionId ?? 0) + 1,
	};
}

/** Sends the computed snapshot delta through `$deltaExtensions`. */
export async function ApplyConfigurationChange(
	RPC: any,

	ExtHostContext: any,

	Data: Record<string, unknown> = ConfigurationData(),

	Change: any = EmptyConfigurationChange,
): Promise<void> {

	const Configuration = RPC.getProxy(ExtHostContext.ExtHostConfiguration);

	await Configuration.$acceptConfigurationChanged(Data, Change);
}

export async function ApplyExtensionDelta(
	RPC: any,

	ExtHostContext: any,

	Previous: any,

	Next: any,
): Promise<void> {

	const ExtensionService = RPC.getProxy(
		ExtHostContext.ExtHostExtensionService,
	);

	await ExtensionService.$deltaExtensions(ExtensionDelta(Previous, Next));
}

/** Drives the hosted extension host after the RPC handshake. */
export async function Drive(
	RPC: any,

	ExtHostContext: any,

	InitData: any,

	Delay: number = Number(process.env["LAND_DRIVE_DELAY_MS"] ?? 300),
): Promise<void> {

	await new Promise((Resolve) => setTimeout(Resolve, Delay));

	const Workspace = RPC.getProxy(ExtHostContext.ExtHostWorkspace);

	const Configuration = RPC.getProxy(ExtHostContext.ExtHostConfiguration);

	const ExtensionService = RPC.getProxy(
		ExtHostContext.ExtHostExtensionService,
	);

	const Data = ConfigurationData();

	Workspace.$initializeWorkspace(null, 1, true);

	Configuration.$initializeConfiguration(Data);

	await Configuration.$acceptConfigurationChanged(
		Data,

		EmptyConfigurationChange,
	);

	await ExtensionService.$startExtensionHost({
		addActivationEvents: InitData.extensions.activationEvents ?? {},
		myToAdd: InitData.extensions.myExtensions ?? [],
		myToRemove: [],
		toAdd: InitData.extensions.allExtensions ?? [],
		toRemove: [],
		versionId: InitData.extensions.versionId ?? 1,
	});

	const Event = process.env["LAND_ACTIVATE_EVENT"] ?? "*";

	if (Event.length > 0) {
		await ExtensionService.$activateByEvent(Event, 0);
	}

	const DeltaFile = process.env["LAND_EXTENSION_DELTA_FILE"]?.trim();

	if (DeltaFile) {
		const Next = JSON.parse(readFileSync(DeltaFile, "utf8"));

		await ApplyExtensionDelta(
			RPC,

			ExtHostContext,

			InitData.extensions,

			Next,
		);
	}

	console.log("[cocoon] vanilla extension host started");
}
