/**
 * # Cocoon/Source/Debug/Server/Function/ParseMode.ts: parses the `DebugServer` layer mode.
 *
 * @module Cocoon/Debug/Server/Function/ParseMode
 */

import { ReadDebugServer } from "@codeeditorland/common/Generated/EnvironmentRegistry/Cocoon.js";

import type LayerMode from "../Type/LayerMode.js";

/** Parses `DebugServer` into a layer mode; unknown values disable the server. */
export default (): LayerMode => {

	const Raw = (ReadDebugServer() ?? "").trim().toLowerCase();

	if (
		Raw === "" ||
		Raw === "0" ||
		Raw === "false" ||
		Raw === "off" ||
		Raw === "no"
	)

		return "off";

	if (Raw === "mountain" || Raw === "m" || Raw === "native" || Raw === "rust")

		return "mountain";

	if (
		Raw === "cocoon" ||
		Raw === "c" ||
		Raw === "eh" ||
		Raw === "extension-host" ||
		Raw === "node"
	)

		return "cocoon";

	if (Raw === "both" || Raw === "all" || Raw === "dual") return "both";

	if (Raw === "1" || Raw === "true" || Raw === "on" || Raw === "yes")

		return "mountain"; // alias: 1 = mountain-only

	return "off";
};
