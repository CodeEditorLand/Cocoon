/**
 * # Cocoon/Source/Protocol/Drive/Value/DriveCalls.ts: declared ExtHost methods Cocoon drives.
 *
 * @module Protocol/Drive/Value/DriveCalls
 */

/** Declared `ExtHost*Shape` methods Cocoon drives. */
const DriveCalls: ReadonlyArray<{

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

export default DriveCalls;
