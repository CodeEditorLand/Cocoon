/**
 * # Cocoon/Source/Protocol/Drive/Function/ApplyConfigurationChange.ts: sends a runtime configuration change.
 *
 * @module Protocol/Drive/Function/ApplyConfigurationChange
 */

import ConfigurationData from "./ConfigurationData.js";

import EmptyConfigurationChange from "../Value/EmptyConfigurationChange.js";

/** Sends a runtime configuration update through `$acceptConfigurationChanged`. */
export default (async (
	RPC: any,

	ExtHostContext: any,

	Data: Record<string, unknown> = ConfigurationData(),

	Change: any = EmptyConfigurationChange,
): Promise<void> => {
	await RPC.getProxy(
		ExtHostContext.ExtHostConfiguration,
	).$acceptConfigurationChanged(Data, Change);
});
