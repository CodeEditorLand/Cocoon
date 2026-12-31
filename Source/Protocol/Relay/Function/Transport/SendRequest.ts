/**
 * # Cocoon/Source/Protocol/Relay/Function/Transport/SendRequest.ts: one HTTP/2 Relay attempt to Mountain's Vine gRPC service.
 *
 * @module Protocol/Relay/Function/Transport/SendRequest
 */

import * as http2 from "node:http2";

import {
	DecodeBoundaryJSON,
	FailBoundary,
} from "@codeeditorland/common/Target/Function/Boundary.js";

import {
	ScheduleTimeout,
	SystemClock,
	type Timer,
} from "@codeeditorland/common/Target/Function/Clock.js";

import { ErrorCode } from "@codeeditorland/common/Target/Function/ErrorTaxonomy/Constants.js";

import { DecodegRPCMessage } from "@codeeditorland/wind/Target/Transport/Codec.js";

import DropFileDataMethod from "../../Value/DropFileDataMethod.js";

import LanguageFileDataMethods from "../../Value/LanguageFileDataMethods.js";

import RelayPath from "../../Value/RelayPath.js";

import RelayTokenHeader from "../../Value/RelayTokenHeader.js";

import State from "../../Value/State.js";

import DecodeResponse from "../Codec/DecodeResponse.js";

import EncodeRequest from "../Codec/EncodeRequest.js";

import Frame from "../Codec/Frame.js";

import Unframe from "../Codec/Unframe.js";

import type FlowRequest from "../Flow/Interface/FlowRequest.js";

import AcquireSession, { WatchSessionError } from "./AcquireSession.js";

import ClassifyRelayErrorCode from "./ClassifyRelayErrorCode.js";

import ClassifyRelayStatus from "./ClassifyRelayStatus.js";

import CreateRelayFailure from "./CreateRelayFailure.js";

import DecodeDropFileData from "./DecodeDropFileData.js";

import ResolveShowTextDocumentEditor from "./ResolveShowTextDocumentEditor.js";

/**
 * Send one `Vine.CocoonService/ProcessMountainRequest` over the shared HTTP/2
 * session and resolve with the decoded result.
 *
 * The caller (the Relay flow controller) bounds how many of these attempts
 * run concurrently; this function owns only one attempt's stream, timer and
 * response decoding. It allocates a fresh request id per attempt so a retry
 * never collides with a still-registered cancellation entry on Mountain.
 */
export default (Request: FlowRequest): Promise<any> => {
	const {
		Surface,

		Method,

		WireMethod,

		ParamText,

		Arguments,

		Token,

		Timeout,

		URL,

		Options,
	} = Request;

	const Clock = Request.Clock ?? SystemClock;

	const ID = ++State.Counter;

	const Body = Frame(
		EncodeRequest(ID, WireMethod, Buffer.from(ParamText, "utf8")),
	);

	return new Promise((Resolve, Reject) => {
		const Client = AcquireSession(URL, Options);

		let Settled = false;

		let Timer: Timer | undefined;

		let Request_: http2.ClientHttp2Stream | undefined;

		let Fail: (Failure: Error) => void;

		let UnwatchSessionError: (() => void) | undefined;

		const OnSessionError = (Failure: Error): void => {
			Fail(
				CreateRelayFailure(
					ErrorCode.Unavailable,

					`Relay:Connect:${Failure.message}`,
				),
			);
		};

		const Cleanup = (): void => {
			Timer?.Cancel();

			UnwatchSessionError?.();

			UnwatchSessionError = undefined;
		};

		Fail = (Failure: Error): void => {
			if (Settled) return;

			Settled = true;

			Cleanup();

			try {
				Request_?.close(http2.constants.NGHTTP2_CANCEL);
			} catch {}

			Reject(Failure);
		};

		Timer = ScheduleTimeout(
			Clock,

			() => {
				Fail(
					CreateRelayFailure(
						ErrorCode.Timeout,

						`Relay:Timeout:${Surface}/${Method}:${Timeout}ms`,
					),
				);
			},

			Timeout,
		);

		// Subscribe through the session's single shared error fan-out;
		// adding a listener per pending RPC exceeded Node's default
		// MaxListeners budget on the shared ClientHttp2Session.
		UnwatchSessionError = WatchSessionError(Client, OnSessionError);

		const Headers: Record<string, string> = {
			":method": "POST",

			":path": RelayPath,

			"content-type": "application/grpc",

			te: "trailers",
		};

		if (Token) {
			Headers[RelayTokenHeader] = Token;
		}

		try {
			Request_ = Client.request(Headers);
		} catch (Failure) {
			Fail(
				CreateRelayFailure(
					ErrorCode.Unavailable,

					`Relay:Stream:${Failure instanceof Error ? Failure.message : String(Failure)}`,
				),
			);

			return;
		}

		const Stream = Request_;

		if (!Stream) return;

		const Chunks: Buffer[] = [];

		let Status = "0";

		let Message = "";

		const ReadStatus = (Source: Record<string, any>): void => {
			if (Source["grpc-status"] !== undefined) {
				Status = String(Source["grpc-status"]);
			}

			if (Source["grpc-message"] !== undefined) {
				Message = String(Source["grpc-message"]);
			}
		};

		Stream.on("response", (ResponseHeaders: Record<string, any>) => {
			ReadStatus(ResponseHeaders);
		});

		Stream.on("data", (Chunk: Buffer | string) => {
			Chunks.push(
				typeof Chunk === "string"
					? Buffer.from(Chunk)
					: Buffer.from(Chunk),
			);
		});

		Stream.on("trailers", (Trailers: Record<string, any>) => {
			ReadStatus(Trailers);
		});

		Stream.on("error", (Failure: Error) => {
			Fail(
				CreateRelayFailure(
					ErrorCode.Unavailable,

					`Relay:Stream:${Failure.message}`,
				),
			);
		});

		Stream.on("end", () => {
			if (Settled) return;

			if (Status !== "0") {
				Fail(
					CreateRelayFailure(
						ClassifyRelayStatus(Status),

						`Relay:Status:${Status}:${DecodegRPCMessage(Message) || "unknown"}`,
					),
				);

				return;
			}

			try {
				const Message_ = Unframe(Buffer.concat(Chunks));

				if (!Message_) {
					Fail(
						CreateRelayFailure(
							ErrorCode.InvalidFrame,

							"Relay:Response:empty_frame",
						),
					);

					return;
				}

				const Response = DecodeResponse(Message_);

				if (Response.Error) {
					Fail(
						CreateRelayFailure(
							ClassifyRelayErrorCode(Response.Error.Code),

							`Relay:Remote:${Response.Error.Code}:${Response.Error.Message}`,
						),
					);

					return;
				}

				const Text = Response.Result.toString("utf8").trim();

				let Value: unknown = undefined;

				if (Text.length > 0) {
					const Decoded = DecodeBoundaryJSON(Text);

					if (!Decoded.Accept) {
						FailBoundary(
							Decoded.Diagnostic.Body.Path,

							Decoded.Diagnostic.Body.Message,

							Decoded.Diagnostic.Body.Code,
						);
					}

					Value = Decoded.Value;
				}

				const Finish = (Final: unknown): void => {
					if (Settled) return;

					Settled = true;

					Cleanup();

					Resolve(Final);
				};

				if (WireMethod === "showTextDocument") {
					// Mountain already answered; the editor-id resolver has
					// its own bounded wait, so the RPC timer must not reject
					// while the ext-host editor mirror catches up.
					Timer?.Cancel();

					void ResolveShowTextDocumentEditor(
						Arguments,

						Value,
					).then(
						(EditorID) => Finish(EditorID),

						() => Finish(undefined),
					);

					return;
				}

				if (
					WireMethod === DropFileDataMethod ||
					LanguageFileDataMethods.has(WireMethod)
				) {
					void DecodeDropFileData(Value).then(
						(Decoded) => Finish(Decoded),

						(Failure: unknown) =>
							Fail(
								Failure instanceof Error
									? Failure
									: new Error(String(Failure)),
							),
					);

					return;
				}

				Finish(Value);
			} catch (Failure: any) {
				Fail(
					Failure instanceof Error
						? Failure
						: new Error(String(Failure)),
				);
			}
		});

		Stream.end(Body);
	});
};
