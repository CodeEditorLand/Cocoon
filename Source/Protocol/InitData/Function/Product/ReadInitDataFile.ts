/**
 * # Cocoon/Source/Protocol/InitData/Function/Product/ReadInitDataFile.ts: reads and normalizes `LAND_INIT_DATA_FILE` when it is set and readable.
 *
 * @module Protocol/InitData/Function/Product/ReadInitDataFile
 */

import fs from "node:fs";

import { ReadLandInitDataFile } from "@codeeditorland/common/Generated/EnvironmentRegistry/Cocoon.js";

import NormalizeInitData from "../Normalize/NormalizeInitData.js";

import ReadJSON from "./ReadJSON.js";

/** Reads and normalizes `LAND_INIT_DATA_FILE` when it is set and readable. */
export default (Product?: any): any => {

	const File = ReadLandInitDataFile();

	if (!File || !fs.existsSync(File)) return undefined;

	return NormalizeInitData(ReadJSON(File), Product);
};
