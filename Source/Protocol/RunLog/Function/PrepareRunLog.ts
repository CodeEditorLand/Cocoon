/**
 * # Cocoon/Source/Protocol/RunLog/Function/PrepareRunLog: create a run-scoped log segment and pointer.
 *
 * @module Protocol/RunLog/Function/PrepareRunLog
 */

import fs from "node:fs";

import path from "node:path";

import { CreateRunLogRecordRow } from "../Interface/RunLogRecord.js";

import type RunLogRecord from "../Interface/RunLogRecord.js";

import BuildRunHeader from "./BuildRunHeader.js";

import CreateRunIdentity, {
	type CreateRunIdentityOptions,
} from "./CreateRunIdentity.js";

import ResolveLogsDirectory from "./ResolveLogsDirectory.js";

/** Creates `<logs>/runs/<runID>/exthost.log`, its metadata and the current-run pointer. */
export default (
	InitData: any,

	Options: CreateRunIdentityOptions = {},
): RunLogRecord => {
	const BaseLogsDirectory = ResolveLogsDirectory(InitData);

	const Identity = CreateRunIdentity(Options);

	const Directory = path.join(
		BaseLogsDirectory,

		"runs",

		Identity.Body.RunID,
	);

	const LogPath = path.join(Directory, "exthost.log");

	const MetadataPath = path.join(Directory, "run.json");

	const PointerPath = path.join(BaseLogsDirectory, "exthost-run.json");

	const Header = BuildRunHeader(Identity, LogPath);

	fs.mkdirSync(Directory, { recursive: true });

	// Preserve existing bytes; append the header once when the file is new.
	if (!fs.existsSync(LogPath) || fs.statSync(LogPath).size === 0) {
		fs.writeFileSync(LogPath, Header, { encoding: "utf8", flag: "a" });
	}

	const Record: RunLogRecord = CreateRunLogRecordRow({
		Schema: "land.exthost-run/1",

		...Identity.Body,

		BaseLogsDirectory,

		Directory,

		LogPath,

		MetadataPath,

		PointerPath,

		Header,
	});

	const Serialized = `${JSON.stringify(Record.Body, null, 2)}\n`;

	fs.writeFileSync(MetadataPath, Serialized, "utf8");

	// Publish the pointer atomically so a probe never reads a half-written
	// JSON document; fall back to a direct write when rename is unavailable.
	const Temporary = `${PointerPath}.${process.pid}.tmp`;

	fs.writeFileSync(Temporary, Serialized, "utf8");

	try {
		fs.renameSync(Temporary, PointerPath);
	} catch {
		fs.writeFileSync(PointerPath, Serialized, "utf8");

		try {
			fs.unlinkSync(Temporary);
		} catch {}
	}

	return Record;
};
