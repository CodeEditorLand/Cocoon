/**
 * # Cocoon/Source/Protocol/Drive.ts: ExtHostContext drive-call boundary.
 *
 * @module Protocol/Drive
 *
 * ## Contract
 *
 * - `DriveCalls`: the four declared `ExtHost*Shape` calls Cocoon makes on the
 *   hosted extension host (`$initializeWorkspace`, `$initializeConfiguration`,
 *   `$startExtensionHost`, `$activateByEvent`), keyed by exact Water surface
 *   name and `$method`; `Test/MainContext.test.ts` proves each exists in Water
 *   `Target/Protocol.json` `shapeMethods`.
 * - `Drive(RPC, ExtHostContext, InitData, Delay?) -> Promise<void>`: waits
 *   `Delay` ms (default 300), gets the `ExtHostWorkspace`, `ExtHostConfiguration`
 *   and `ExtHostExtensionService` proxies, initializes an empty workspace
 *   (`null`) and empty configuration scopes, starts the extension host with
 *   `InitData.extensions`, and activates `LAND_ACTIVATE_EVENT` (default `*`)
 *   with kind `0` when non-empty.
 * - `MUST` call only methods declared in `DriveCalls`; no other proxy method.
 *
 * ## Limits
 *
 * - Initializes an empty workspace and configuration; it does not forward real
 *   workspace folders or settings yet.
 * - Activation kind is fixed at `0`; `autoStart` stays `false` in `InitData`.
 * - `Delay` is a fixed wait for the ext host to attach its RPC proxy; no
 *   readiness handshake beyond the `Initialized` message.
 */

/** Declared `ExtHost*Shape` methods Cocoon drives. */
export const DriveCalls: ReadonlyArray<{
	readonly Shape: string;

	readonly Method: string;
}> = [
	{ Method: "$initializeWorkspace", Shape: "ExtHostWorkspaceShape" },

	{ Method: "$initializeConfiguration", Shape: "ExtHostConfigurationShape" },

	{ Method: "$startExtensionHost", Shape: "ExtHostExtensionServiceShape" },

	{ Method: "$activateByEvent", Shape: "ExtHostExtensionServiceShape" },
];

/** Drives the hosted extension host after the RPC handshake. */
export async function Drive(
	RPC: any,

	ExtHostContext: any,

	InitData: any,

	Delay: number = 300,
): Promise<void> {
	await new Promise((Resolve) => setTimeout(Resolve, Delay));

	const Workspace = RPC.getProxy(ExtHostContext.ExtHostWorkspace);

	const Configuration = RPC.getProxy(ExtHostContext.ExtHostConfiguration);

	const ExtensionService = RPC.getProxy(
		ExtHostContext.ExtHostExtensionService,
	);

	const Empty = { contents: {}, keys: [], overrides: [] };

	Workspace.$initializeWorkspace(null, 1, true);

	Configuration.$initializeConfiguration({
		application: Empty,
		configurationScopes: [],
		defaults: Empty,
		folders: [],
		policy: Empty,
		userLocal: Empty,
		userRemote: Empty,
		workspace: Empty,
	});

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

	console.log("[cocoon] vanilla extension host started");
}
