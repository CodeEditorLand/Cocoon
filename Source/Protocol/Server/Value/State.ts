/**
 * # Cocoon/Source/Protocol/Server/Value/State.ts: mutable Server state.
 *
 * @module Protocol/Server/Value/State
 */

import * as http2 from "node:http2";

import {
	gRPCError,
	gRPCStatus,
} from "@codeeditorland/wind/Target/Transport/Codec.js";

import type ExtHostSink from "../Interface/ExtHostSink.js";

import type MountainNotificationHandler from "../Type/MountainNotificationHandler.js";

import type MountainRequestHandler from "../Type/MountainRequestHandler.js";

/** Mutable module state shared by the Server leaves. */
const State: {

	ExtHost: ExtHostSink | undefined;

	ExtHostReady: boolean;

	PendingExtHostFrames: Uint8Array[];

	PendingExtHostBytes: number;

	ReplyQueue: Promise<void>;

	LastReplyError: string;

	Active: http2.Http2Server | undefined;

	Sessions: Set<http2.ServerHttp2Session>;

	PendingRequests: Map<number, (Reason: string) => void>;

	HandleMountainRequest: MountainRequestHandler;

	HandleMountainNotification: MountainNotificationHandler;
} = {

	Active: undefined,

	ExtHost: undefined,

	ExtHostReady: false,

	HandleMountainNotification: async (Method: string) => {
		throw new gRPCError(
			gRPCStatus.Unimplemented,

			`Cocoon:Server:UnmappedNotification:${Method}`,
		);
	},

	HandleMountainRequest: async (Method: string) => {
		throw new gRPCError(
			gRPCStatus.NotFound,

			`Cocoon:Server:UnmappedRequest:${Method}`,
		);
	},

	LastReplyError: "",

	PendingExtHostBytes: 0,

	PendingExtHostFrames: [],

	PendingRequests: new Map(),

	ReplyQueue: Promise.resolve(),

	Sessions: new Set(),
};

export default State;
