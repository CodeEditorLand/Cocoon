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
 * - `ConfigurationData(InitData?) -> object`: vanilla configuration data shape
 *   (`defaults`/`policy`/`application`/`userLocal`/`userRemote`/`workspace`/
 *   `folders`/`configurationScopes`). When `InitData.landConfiguration` is
 *   present it is normalized through `NormalizeConfigurationData` and returned
 *   with real scope contents; otherwise every scope is empty.
 * - `Drive(RPC, ExtHostContext, InitData, Delay?) -> Promise<void>`: waits
 *   `Delay` ms (default `LAND_DRIVE_DELAY_MS` or 300), gets the
 *   `ExtHostWorkspace`, `ExtHostConfiguration` and `ExtHostExtensionService`
 *   proxies, initializes the workspace from `InitData.workspace` (`null` when
 *   absent) and the configuration from `ConfigurationData(InitData)`, sends
 *   the initial `$acceptConfigurationChanged(Data, { keys: [], overrides: [] })`
 *   so the vanilla configuration contract is exercised with Mountain's
 *   merged settings, starts
 *   the extension host with `InitData.extensions`, and activates
 *   `LAND_ACTIVATE_EVENT` (default `*`) with kind `0` when non-empty.
 *   Before the delay it seeds `Protocol/MainContext` with
 *   `SetExtensionSnapshot(InitData.extensions)` so `$getExtension` answers
 *   from the real normalized extension descriptions during activation.
 * - `ExtensionDelta(Previous, Next) -> object`: vanilla
 *   `IExtensionDescriptionDelta` (`toAdd`/`toRemove`/`addActivationEvents`/
 *   `myToAdd`/`myToRemove`, incrementing `versionId`) keyed by extension id.
 * - `ApplyExtensionDelta(RPC, ExtHostContext, Previous, Next) -> Promise<void>`:
 *   calls `$deltaExtensions` with `ExtensionDelta`.
 * - `ConfigurationInspect(Key, Data?) -> object`: vanilla configuration
 *   inspect shape `{ value, defaultValue, userValue, workspaceValue,
 *   workspaceFolderValue, memoryValue }` resolved from `ConfigurationData`
 *   (nested `contents` path walked by dots, falling back to a flat
 *   `contents[Key]`; precedence memory > workspaceFolder > workspace > user >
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
 * - Forwards the workspace folders from `InitData.workspace` and the
 *   configuration from `InitData.landConfiguration` when Mountain supplies
 *   them; without an init file the scopes stay empty. Runtime updates arrive
 *   through the `configuration.changed` / `$deltaWorkSpaceFolders` reverse
 *   routes (`Protocol/Reverse`), which call the same ext-host methods with the
 *   same data shape.
 * - Activation kind is fixed at `0`; `autoStart` stays `false` in `InitData`.
 * - `Delay` is a fixed wait for the ext host to attach its RPC proxy; no
 *   readiness handshake beyond the `Initialized` message.
 */

import { readFileSync } from "node:fs";

import { NormalizeConfigurationData } from "./InitData.js";

import { SetExtensionSnapshot } from "./MainContext.js";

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

/** Empty vanilla configuration data shape. */
function EmptyConfigurationData(): Record<string, unknown> {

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

/** Vanilla configuration data shape sent to the extension host. */
export function ConfigurationData(
	InitData?: any,
): Record<string, unknown> {

	if (
		InitData &&
		typeof InitData === "object" &&
		InitData.landConfiguration &&
		typeof InitData.landConfiguration === "object"
	) {
		return NormalizeConfigurationData(InitData.landConfiguration);
	}

	return EmptyConfigurationData();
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

	const Read = (Section: string): unknown => {
		const Contents = Data?.[Section]?.contents;

		if (!Contents || typeof Contents !== "object") return undefined;

		if (Object.prototype.hasOwnProperty.call(Contents, Key)) {
			return Contents[Key];
		}

		let Current: any = Contents;

		for (const Part of Key.split(".")) {
			if (Current === null || typeof Current !== "object") {
				return undefined;
			}

			Current = Current[Part];
		}

		return Current;
	};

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

	const PreviousIDs = new Set(PreviousAll.map(ExtensionKey));

	const NextIDs = new Set(NextAll.map(ExtensionKey));

	const PreviousMyIDs = new Set(PreviousMy.map(ExtensionKey));

	const NextMyIDs = new Set(NextMy.map(ExtensionKey));

	return {
		addActivationEvents: Next?.activationEvents ?? {},

		myToAdd: NextMy.filter(
			(Each) => !PreviousMyIDs.has(ExtensionKey(Each)),
		),

		myToRemove: PreviousMy.filter(
			(Each) => !NextMyIDs.has(ExtensionKey(Each)),
		),

		toAdd: NextAll.filter((Each) => !PreviousIDs.has(ExtensionKey(Each))),

		toRemove: PreviousAll.filter(
			(Each) => !NextIDs.has(ExtensionKey(Each)),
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

	await RPC.getProxy(
		ExtHostContext.ExtHostConfiguration,
	).$acceptConfigurationChanged(Data, Change);
}

export async function ApplyExtensionDelta(
	RPC: any,

	ExtHostContext: any,

	Previous: any,

	Next: any,
): Promise<void> {

	await RPC.getProxy(ExtHostContext.ExtHostExtensionService).$deltaExtensions(
		ExtensionDelta(Previous, Next),
	);
}

/** Drives the hosted extension host after the RPC handshake. */
export async function Drive(
	RPC: any,

	ExtHostContext: any,

	InitData: any,

	Delay: number = Number(process.env["LAND_DRIVE_DELAY_MS"] ?? 300),
): Promise<void> {

	// Seed the `$getExtension` snapshot before the ext host starts activating
	// extensions, so `ExtHostExtensionService.getExtension` resolves real
	// descriptions even if Mountain sends `$getExtension` during startup.
	SetExtensionSnapshot(InitData?.extensions);

	await new Promise((Resolve) => setTimeout(Resolve, Delay));

	const Workspace = RPC.getProxy(ExtHostContext.ExtHostWorkspace);

	const Configuration = RPC.getProxy(ExtHostContext.ExtHostConfiguration);

	const ExtensionService = RPC.getProxy(
		ExtHostContext.ExtHostExtensionService,
	);

	const Data = ConfigurationData(InitData);

	Workspace.$initializeWorkspace(InitData.workspace ?? null, 1, true);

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
		await ApplyExtensionDelta(
			RPC,

			ExtHostContext,

			InitData.extensions,

			JSON.parse(readFileSync(DeltaFile, "utf8")),
		);
	}

	console.log("[cocoon] vanilla extension host started");
}
