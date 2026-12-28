/**
 * # Cocoon/Source/Protocol/Drive/Function/ConfigurationData.ts: vanilla configuration data shape.
 *
 * @module Protocol/Drive/Function/ConfigurationData
 */

import { NormalizeConfigurationData } from "../../InitData.js";

import EmptyConfigurationData from "./EmptyConfigurationData.js";

/** Vanilla configuration data shape sent to the extension host. */
export default (InitData?: any): Record<string, unknown> => {

	if (
		InitData &&
		typeof InitData === "object" &&
		InitData.landConfiguration &&
		typeof InitData.landConfiguration === "object"
	) {
		return NormalizeConfigurationData(InitData.landConfiguration);
	}

	return EmptyConfigurationData();
};
