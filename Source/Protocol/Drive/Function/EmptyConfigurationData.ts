/**
 * # Cocoon/Source/Protocol/Drive/Function/EmptyConfigurationData.ts: empty vanilla configuration data shape.
 *
 * @module Protocol/Drive/Function/EmptyConfigurationData
 */

/** Empty vanilla configuration data shape. */
export default (): Record<string, unknown> => {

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
};
