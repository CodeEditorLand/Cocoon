/**
 * # Cocoon/Source/Protocol/Reverse/Core/Registry/Value/ReverseRegistry.ts: ReverseRegistry.
 *
 * @module Protocol/Reverse/Core/Registry/Value/ReverseRegistry
 */

import { ReverseRoutes } from "../../../../Generated/ReverseRoutes.js";

import ReverseNotifications from "../../../Route/Value/ReverseNotifications.js";

import ReverseRequests from "../../../Route/Value/ReverseRequests.js";

import CreateReverseRegistry from "../Function/CreateReverseRegistry.js";

import RetainedRoutes from "./RetainedRoutes.js";

/** Runtime reverse dispatch tables derived from the generated route manifest overlaid by RetainedRoutes. */

const IsRetained = (Key: string): boolean =>
	RetainedRoutes.some((Row) => Row.Key === Key);

const RuntimeRows = [
	...ReverseRoutes.filter((Row) => !IsRetained(Row.Key)),

	...RetainedRoutes,
];

export default CreateReverseRegistry(
	RuntimeRows,

	ReverseNotifications,

	ReverseRequests,
);
