/**
 * # Cocoon/Test/Reverse/Function/RouteSkyMethods.ts: test body proving the reverse registry tables route Sky methods to the vanilla ExtHostContext proxies.
 *
 * @module Test/Reverse/Function/RouteSkyMethods
 *
 * Composes the expected key lists under `RouteSkyMethods/Value/` and the table,
 * count and route shape/proxy assertion leaves under `RouteSkyMethods/Function/`
 * in the original assertion order.
 */

import AssertConfigurationRoutes from "./RouteSkyMethods/Function/AssertConfigurationRoutes.js";

import AssertCustomEditorRoutes from "./RouteSkyMethods/Function/AssertCustomEditorRoutes.js";

import AssertDebugFocusRoute from "./RouteSkyMethods/Function/AssertDebugFocusRoute.js";

import AssertExtensionServiceRoutes from "./RouteSkyMethods/Function/AssertExtensionServiceRoutes.js";

import AssertProgressRoute from "./RouteSkyMethods/Function/AssertProgressRoute.js";

import AssertReverseNotificationKeys from "./RouteSkyMethods/Function/AssertReverseNotificationKeys.js";

import AssertReverseRegistryCounts from "./RouteSkyMethods/Function/AssertReverseRegistryCounts.js";

import AssertReverseRequestKeys from "./RouteSkyMethods/Function/AssertReverseRequestKeys.js";

import AssertSCMRoutes from "./RouteSkyMethods/Function/AssertSCMRoutes.js";

import AssertTreeRoutes from "./RouteSkyMethods/Function/AssertTreeRoutes.js";

import AssertWebviewDeserializeRoute from "./RouteSkyMethods/Function/AssertWebviewDeserializeRoute.js";

import AssertWebviewRoutes from "./RouteSkyMethods/Function/AssertWebviewRoutes.js";

import AssertWorkspaceDeltaRoute from "./RouteSkyMethods/Function/AssertWorkspaceDeltaRoute.js";

/** Assert both reverse tables, their counts and the route shape and proxy selectors. */
export default (): void => {
	AssertReverseNotificationKeys();

	AssertReverseRequestKeys();

	AssertReverseRegistryCounts();

	AssertWebviewRoutes();

	AssertProgressRoute();

	AssertConfigurationRoutes();

	AssertWorkspaceDeltaRoute();

	AssertExtensionServiceRoutes();

	AssertTreeRoutes();

	AssertSCMRoutes();

	AssertWebviewDeserializeRoute();

	AssertCustomEditorRoutes();

	AssertDebugFocusRoute();
};
