/**
 * # Cocoon/Test/RelayIntegration/Function/ClearEnvironment.ts: clears the Relay route environment variables before each route scenario.
 *
 * @module Test/RelayIntegration/Function/ClearEnvironment
 */

import EnvironmentKeys from "../Value/EnvironmentKeys.js";

import SetEnvironment from "./SetEnvironment.js";

/** Clear every route, token and Mountain transport variable through `SetEnvironment`. */
export default (): void => {
	for (const Key of EnvironmentKeys) {
		SetEnvironment(Key, undefined);
	}
};
