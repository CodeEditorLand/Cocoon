/**
 * # Cocoon/Source/Protocol/Reverse/URIOpener/Route/URIOpenerRequestRoutes.ts: URIOpenerRequestRoutes.
 *
 * @module Protocol/Reverse/URIOpener/Route/URIOpenerRequestRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import CanOpenURIArgs from "../Function/CanOpenURIArgs.js";

import OpenURIArgs from "../Function/OpenURIArgs.js";

import URIOpenerRequestRoute from "../Function/URIOpenerRequestRoute.js";

/** Reverse requests for external URI opener evaluation and opening. */

const URIOpenerRequestRoutes: Record<string, ReverseRoute> = {

	$canOpenUri: URIOpenerRequestRoute(
		"$canOpenUri",

		CanOpenURIArgs,
	),

	$openUri: URIOpenerRequestRoute("$openUri", OpenURIArgs),

	ExtHostUriOpeners$canOpenUri: URIOpenerRequestRoute(
		"$canOpenUri",

		CanOpenURIArgs,
	),

	ExtHostUriOpeners$openUri: URIOpenerRequestRoute(
		"$openUri",

		OpenURIArgs,
	),
};

export default URIOpenerRequestRoutes;
