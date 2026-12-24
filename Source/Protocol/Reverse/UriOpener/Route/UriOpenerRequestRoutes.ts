/**
 * # Cocoon/Source/Protocol/Reverse/UriOpener/Route/UriOpenerRequestRoutes.ts: UriOpenerRequestRoutes.
 *
 * @module Protocol/Reverse/UriOpener/Route/UriOpenerRequestRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import CanOpenUriArgs from "../Function/CanOpenUriArgs.js";

import OpenUriArgs from "../Function/OpenUriArgs.js";

import UriOpenerRequestRoute from "../Function/UriOpenerRequestRoute.js";

/** Reverse requests for external URI opener evaluation and opening. */

const UriOpenerRequestRoutes: Record<string, ReverseRoute> = {
	$canOpenUri: UriOpenerRequestRoute(
		"$canOpenUri",

		CanOpenUriArgs,
	),

	$openUri: UriOpenerRequestRoute("$openUri", OpenUriArgs),

	ExtHostUriOpeners$canOpenUri: UriOpenerRequestRoute(
		"$canOpenUri",

		CanOpenUriArgs,
	),

	ExtHostUriOpeners$openUri: UriOpenerRequestRoute(
		"$openUri",

		OpenUriArgs,
	),
};

export default UriOpenerRequestRoutes;
