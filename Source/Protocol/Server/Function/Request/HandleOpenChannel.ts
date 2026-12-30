/**
 * # Cocoon/Source/Protocol/Server/Function/Request/HandleOpenChannel.ts: handles `OpenChannelFromMountain` (bidirectional Envelope stream).
 *
 * @module Protocol/Server/Function/Request/HandleOpenChannel
 */

import * as http2 from "node:http2";

import RecordDiagnostic, {
	DiagnosticEvent,
} from "@codeeditorland/common/Target/Function/RecordDiagnostic.js";

import { DrainFrames } from "@codeeditorland/wind/Target/Transport/Codec.js";

import MessageOf from "../Stream/MessageOf.js";

import DispatchEnvelope from "./DispatchEnvelope.js";

/** Handles `OpenChannelFromMountain` (bidirectional Envelope stream). */
export default async (Stream: http2.ServerHttp2Stream): Promise<void> => {

	try {
		Stream.respond(
			{ ":status": 200, "content-type": "application/grpc" },

			{ waitForTrailers: true },
		);

		Stream.on("wantTrailers", () => {
			try {
				Stream.sendTrailers({ "grpc-status": "0" });
			} catch {
				/* swallow-policy: justified idempotent stream teardown */
			}
		});
	} catch (Failure) {
		RecordDiagnostic(
			DiagnosticEvent.CocoonBridgeRequestFailed,

			Failure instanceof Error ? Failure.message : String(Failure),

			{
				FailureName:
					Failure instanceof Error ? Failure.name : typeof Failure,
				Source: "HandleOpenChannel.ts:Stream.respond",
			},
		);

		return;
	}

	let Pending: Buffer = Buffer.alloc(0);

	let Chain: Promise<void> = Promise.resolve();

	Stream.on("data", (Chunk: Buffer | string) => {
		Pending = Buffer.concat([
			Pending,

			typeof Chunk === "string" ? Buffer.from(Chunk) : Buffer.from(Chunk),
		]);

		let Drained: ReturnType<typeof DrainFrames>;

		try {
			Drained = DrainFrames(Pending);
		} catch {
			try {
				Stream.close(http2.constants.NGHTTP2_PROTOCOL_ERROR);
			} catch {
				/* swallow-policy: justified idempotent stream teardown */
			}

			return;
		}

		Pending = Buffer.from(Drained.Rest);

		for (const Message of Drained.Messages) {
			const FrameMessage = Buffer.from(Message);

			Chain = Chain.then(() =>
				DispatchEnvelope(Stream, FrameMessage).catch(
					(Failure: unknown) => {
						console.error(
							"[cocoon] channel dispatch failed:",

							MessageOf(Failure),
						);
					},
				),
			);
		}
	});

	Stream.on("end", () => {
		Chain.finally(() => {
			try {
				Stream.end();
			} catch {
				/* swallow-policy: justified idempotent stream teardown */
			}
		});
	});

	Stream.on("error", () => {});
};
