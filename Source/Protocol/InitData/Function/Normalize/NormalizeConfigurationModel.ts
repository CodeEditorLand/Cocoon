/**
 * # Cocoon/Source/Protocol/InitData/Function/Normalize/NormalizeConfigurationModel.ts: normalizes one vanilla ConfigurationModel scope.
 *
 * @module Protocol/InitData/Function/Normalize/NormalizeConfigurationModel
 */

/** Normalizes one vanilla `ConfigurationModel` scope. */
export default (Value: any): any => {

	if (!Value || typeof Value !== "object" || Array.isArray(Value)) {
		return { contents: {}, keys: [], overrides: [] };
	}

	const Model: any = { ...Value };

	if (
		!Model.contents ||
		typeof Model.contents !== "object" ||
		Array.isArray(Model.contents)
	) {
		Model.contents = {};
	}

	if (!Array.isArray(Model.keys)) Model.keys = [];

	if (!Array.isArray(Model.overrides)) Model.overrides = [];

	return Model;
};
