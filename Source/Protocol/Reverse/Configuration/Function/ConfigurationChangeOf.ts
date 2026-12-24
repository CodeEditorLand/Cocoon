/**
 * # Cocoon/Source/Protocol/Reverse/Configuration/Function/ConfigurationChangeOf.ts: ConfigurationChangeOf.
 *
 * @module Protocol/Reverse/Configuration/Function/ConfigurationChangeOf
 */

/** Extracts a vanilla `IConfigurationChange` (`{ keys, overrides }`). */

export default (Payload: any): {
	keys: any[];

	overrides: any[];
} => {
	const Change = Payload?.change;

	const Keys = Array.isArray(Change?.keys)
		? Change.keys
		: Array.isArray(Payload?.keys)
			? Payload.keys
			: [];

	const Overrides = Array.isArray(Change?.overrides)
		? Change.overrides
		: Array.isArray(Payload?.overrides)
			? Payload.overrides
			: [];

	return { keys: [...Keys], overrides: [...Overrides] };
};
