/**
 * # Cocoon/Source/Protocol/Reverse/Core/Registry/Value/ReverseRegistry.ts: ReverseRegistry.
 *
 * @module Protocol/Reverse/Core/Registry/Value/ReverseRegistry
 */

import { ReverseRoutes } from "../../../../Generated/ReverseRoutes.js";

import ReverseNotifications from "../../../Route/Value/ReverseNotifications.js";

import ReverseRequests from "../../../Route/Value/ReverseRequests.js";

import CreateReverseRegistry from "../Function/CreateReverseRegistry.js";

/** Runtime reverse dispatch tables derived from the generated route manifest. */

export default CreateReverseRegistry(
	ReverseRoutes,

	ReverseNotifications,

	ReverseRequests,
);
