/**
 * # Cocoon/Test/RelayIntegration/Value/EnvironmentKeys.ts: environment variable names cleared before each Relay integration route scenario.
 *
 * @module Test/RelayIntegration/Value/EnvironmentKeys
 */

/** Route, token and Mountain transport variables cleared before each scenario. */
export default [
	"LandRoute",

	"LandProfile",

	"LandShell",

	"LandWorkbench",

	"LandExtensionHost",

	"LandTransport",

	"LandCompile",

	"VINE_AUTH_TOKEN",

	"LAND_MOUNTAIN_GRPC",

	"MOUNTAIN_GRPC_HOST",

	"MOUNTAIN_GRPC_PORT",

	"MOUNTAIN_ENABLE_TLS",

	"MOUNTAIN_TLS_CA",
] as const;
