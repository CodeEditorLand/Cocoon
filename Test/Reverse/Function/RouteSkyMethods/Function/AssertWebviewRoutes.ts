/**
 * # Cocoon/Test/Reverse/Function/RouteSkyMethods/Function/AssertWebviewRoutes.ts: asserts webview message, dispose, view-state and resolve routes select their shape and proxy.
 *
 * @module Test/Reverse/Function/RouteSkyMethods/Function/AssertWebviewRoutes
 */

import { expect } from "vitest";

import ReverseNotifications from "../../../../../Source/Protocol/Reverse/Route/Value/ReverseNotifications.js";

import ReverseRequests from "../../../../../Source/Protocol/Reverse/Route/Value/ReverseRequests.js";

import RouteProxyOf from "../../RouteProxyOf.js";

import ShapeOf from "../../ShapeOf.js";

/** Assert webview message, dispose, view-state and resolve routes select their shape and proxy. */
export default (): void => {
	expect(
		ShapeOf(ReverseNotifications["webview.message"], {}),

		"webview.message shape",
	).toBe("ExtHostWebviews");

	expect(
		RouteProxyOf(ReverseNotifications["webview.message"], {}),

		"webview.message method",
	).toBe("$onMessage");

	expect(
		ShapeOf(ReverseNotifications["webview.dispose"], {
			handle: "panel-1",
		}),
	).toBe("ExtHostWebviewPanels");

	expect(
		RouteProxyOf(ReverseNotifications["webview.dispose"], {
			handle: "panel-1",
		}),
	).toBe("$onDidDisposeWebviewPanel");

	expect(
		ShapeOf(ReverseNotifications["webview.dispose"], {
			handle: "view-1",

			viewId: "land.view",
		}),
	).toBe("ExtHostWebviewViews");

	expect(
		RouteProxyOf(ReverseNotifications["webview.dispose"], {
			handle: "view-1",

			viewId: "land.view",
		}),
	).toBe("$disposeWebviewView");

	expect(
		ShapeOf(ReverseNotifications["webview.viewState"], {
			handle: "panel-1",
		}),
	).toBe("ExtHostWebviewPanels");

	expect(
		RouteProxyOf(ReverseNotifications["webview.viewState"], {
			handle: "panel-1",
		}),
	).toBe("$onDidChangeWebviewPanelViewStates");

	expect(
		ShapeOf(ReverseNotifications["webview.viewState"], {
			handle: "view-1",

			viewId: "land.view",
		}),
	).toBe("ExtHostWebviewViews");

	expect(
		RouteProxyOf(ReverseNotifications["webview.viewState"], {
			handle: "view-1",

			viewId: "land.view",
		}),
	).toBe("$onDidChangeWebviewViewVisibility");

	expect(
		ShapeOf(ReverseRequests["webview.resolveView"], {}),

		"webview.resolveView shape",
	).toBe("ExtHostWebviewViews");

	expect(
		RouteProxyOf(ReverseRequests["webview.resolveView"], {}),

		"webview.resolveView method",
	).toBe("$resolveWebviewView");
};
