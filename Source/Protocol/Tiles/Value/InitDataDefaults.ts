/**
 * # Cocoon/Source/Protocol/Tiles/Value/InitDataDefaults.ts: explicit InitData defaults.
 *
 * @module Protocol/Tiles/Value/InitDataDefaults
 */

/**
 * Explicit `InitData` defaults with the reason each default is chosen.
 *
 * `environment.appLanguage` and `environment.appUriScheme` are not listed
 * here: they are resolved from the host (`Protocol/InitData`'s
 * `ResolveLanguage` / `ResolveURIScheme`), so their values are
 * environment-dependent rather than fixed defaults.
 */
const InitDataDefaults: ReadonlyArray<{

	readonly Field: string;

	readonly Value: unknown;

	readonly Reason: string;
}> = [
	{

		Field: "autoStart",

		Reason: "Cocoon drives activation explicitly via Drive",

		Value: false,
	},

	{

		Field: "uiKind",

		Reason: "desktop extension host kind",

		Value: 1,
	},

	{

		Field: "workspace",

		Reason: "empty workspace until a workspace Tile exists",

		Value: null,
	},

	{

		Field: "remote.isRemote",

		Reason: "local extension host, no remote authority",

		Value: false,
	},

	{

		Field: "logLevel",

		Reason: "default ext-host log level",

		Value: 3,
	},

	{

		Field: "version",

		Reason: "product version fallback when product.json is absent",

		Value: "1.118.0",
	},

	{

		Field: "commit",

		Reason: "product commit fallback when product.json is absent",

		Value: "dev",
	},

	{

		Field: "quality",

		Reason: "product quality fallback when product.json is absent",

		Value: "stable",
	},

	{

		Field: "environment.appName",

		Reason: "product name fallback when product.json is absent",

		Value: "Land",
	},

	{

		Field: "telemetryInfo.devDeviceId",

		Reason: "fixed dev seed; telemetry is opt-in OTLP only",

		Value: "land-dev-device",
	},

	{

		Field: "telemetryInfo.machineId",

		Reason: "fixed dev seed; telemetry is opt-in OTLP only",

		Value: "land-machine",
	},

	{

		Field: "telemetryInfo.sqmId",

		Reason: "fixed dev seed; telemetry is opt-in OTLP only",

		Value: "land-sqm",
	},
];

export default InitDataDefaults;
