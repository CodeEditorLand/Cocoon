/**
 * # Cocoon/Source/Protocol/Reverse/FileSystem/Event/Function/FileWatcherEventsOf.ts: FileWatcherEventsOf.
 *
 * @module Protocol/Reverse/FileSystem/Event/Function/FileWatcherEventsOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import FileEventSessionOfHandle from "./FileEventSessionOfHandle.js";

import FileEventURIOf from "./FileEventURIOf.js";

/** Builds vanilla `$onFileEvent` arguments from Mountain's watcher event. */

export default (
	Payload: any,

	Method: string = "$fileWatcher:event",
): any => {

	const Record = Array.isArray(Payload) ? Payload[0] : Payload;

	if (!Record || typeof Record !== "object") {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidFileEvent:${Method}`,
		);
	}

	const Events: any = { changed: [], created: [], deleted: [] };

	// Session matching: vanilla `$onFileEvent` carries `session` as a number;
	// Mountain's legacy payload derives it from the `fs-event-<session>`
	// handle. Invalid explicit sessions and malformed `fs-event-` handles are
	// explicit errors rather than a silent broadcast.
	const HasSession =
		Object.prototype.hasOwnProperty.call(Record, "session") &&
		Record.session !== undefined &&
		Record.session !== null;

	if (HasSession) {
		const Session =
			typeof Record.session === "number"
				? Record.session
				: typeof Record.session === "string" &&
					  Record.session.trim().length > 0
					? Number(Record.session)

					: NaN;

		if (!Number.isFinite(Session)) {
			throw new gRPCError(
				gRPCStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidFileEventSession:${Method}`,
			);
		}

		Events.session = Session;
	} else {
		const Handle = Record.handle;

		if (
			Handle !== undefined &&
			Handle !== null &&
			typeof Handle !== "string" &&
			typeof Handle !== "number"
		) {
			throw new gRPCError(
				gRPCStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidFileEventHandle:${Method}`,
			);
		}

		const Session = FileEventSessionOfHandle(Handle, Method);

		if (Session !== undefined) {
			Events.session = Session;
		}
	}

	// Vanilla / Mountain-current shape: per-kind URI arrays. Legacy
	// `{ handle, kind, path }` remains accepted when no array carries an
	// entry.
	let HasArrayEntries = false;

	let HasArrays = false;

	for (const Kind of ["created", "changed", "deleted"] as const) {
		const Raw = Record[Kind];

		if (Array.isArray(Raw)) {
			HasArrays = true;

			for (const Entry of Raw) {
				Events[Kind].push(FileEventURIOf(Entry, Method));
			}

			if (Events[Kind].length > 0) {
				HasArrayEntries = true;
			}
		} else if (Raw !== undefined && Raw !== null) {
			throw new gRPCError(
				gRPCStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidFileEvent:${Method}`,
			);
		}
	}

	if (HasArrayEntries || (HasArrays && Record.kind === undefined)) {
		return Events;
	}

	const Kind =
		typeof Record.kind === "string" ? Record.kind.toLowerCase() : "";

	const PathRaw = Record.path ?? Record.uri ?? Record.resource;

	if (
		Kind !== "create" &&
		Kind !== "created" &&
		Kind !== "add" &&
		Kind !== "added" &&
		Kind !== "delete" &&
		Kind !== "deleted" &&
		Kind !== "remove" &&
		Kind !== "removed" &&
		Kind !== "change" &&
		Kind !== "changed" &&
		Kind !== "modify" &&
		Kind !== "modified" &&
		Kind !== "update" &&
		Kind !== "updated"
	) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidFileEventKind:${Method}`,
		);
	}

	const Uri = FileEventURIOf(PathRaw, Method);

	if (
		Kind === "create" ||
		Kind === "created" ||
		Kind === "add" ||
		Kind === "added"
	) {
		Events.created.push(Uri);
	} else if (
		Kind === "delete" ||
		Kind === "deleted" ||
		Kind === "remove" ||
		Kind === "removed"
	) {
		Events.deleted.push(Uri);
	} else {
		Events.changed.push(Uri);
	}

	return Events;
};
