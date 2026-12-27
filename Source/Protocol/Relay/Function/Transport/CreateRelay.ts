/**
 * # Cocoon/Source/Protocol/Relay/Function/Transport/CreateRelay.ts: creates the Relay hook that forwards `MainThread*Shape` calls to Mountain.
 *
 * @module Protocol/Relay/Function/Transport/CreateRelay
 */

import * as http2 from "node:http2";

import { DecodegRPCMessage } from "@codeeditorland/wind/Target/Transport/Codec.js";

import AllowsPeer from "../../../../Configuration/Route/Function/AllowsPeer.js";

import PolicyOf from "../../../../Configuration/Route/Function/PolicyOf.js";

import RouteFromEnv from "../../../../Configuration/Route/Function/RouteFromEnv.js";

import type RelayHook from "../../Type/RelayHook.js";

import type RelayOptions from "../../Interface/RelayOptions.js";

import DropFileDataMethod from "../../Value/DropFileDataMethod.js";

import LanguageFileDataMethods from "../../Value/LanguageFileDataMethods.js";

import RelayPath from "../../Value/RelayPath.js";

import RelayTokenHeader from "../../Value/RelayTokenHeader.js";

import State from "../../Value/State.js";

import Connection from "../Address/Connection.js";

import RelayAddress from "../Address/RelayAddress.js";

import RequireTLS from "../Address/RequireTLS.js";

import SplitAddress from "../Address/SplitAddress.js";

import AcquireSession, { WatchSessionError } from "./AcquireSession.js";

import DecodeResponse from "../Codec/DecodeResponse.js";

import EncodeRequest from "../Codec/EncodeRequest.js";

import Frame from "../Codec/Frame.js";

import Unframe from "../Codec/Unframe.js";

import EncodeWebviewPostMessage from "../Method/EncodeWebviewPostMessage.js";

import RelayMethod from "../Method/RelayMethod.js";

import RelayParameters from "../Method/RelayParameters.js";

import InterceptMainThreadCall from "../Queue/InterceptMainThreadCall.js";

import DecodeDropFileData from "./DecodeDropFileData.js";

import ResolveShowTextDocumentEditor from "./ResolveShowTextDocumentEditor.js";

/**
 * Creates the Relay hook that forwards `MainThread*Shape` `Relay` calls to
 * Mountain's `Vine.CocoonService/ProcessMountainRequest` over loopback gRPC.
 */
export default (Options: RelayOptions = {}): RelayHook => {
	const Timeout = Options.Timeout ?? 5000;

	// `$showMessage` with actions waits for the user to click or dismiss a
	// notification; Mountain waits up to 300 s for that UI reply, so the
	// default 5 s RPC timeout would reject before the user can choose.
	const ShowMessageTimeout = Options.Timeout ?? 300_000;

	return (Surface: string, Method: string, Arguments: any[]) => {
		const Local = InterceptMainThreadCall(Surface, Method, Arguments);

		if (Local) return Local.Value;

		const ID = ++State.Counter;

		const Address = Options.Address ?? RelayAddress();

		const Token = Options.Token ?? process.env["VINE_AUTH_TOKEN"]?.trim();

		const WireMethod = RelayMethod(Surface, Method);

		const MethodTimeout =
			WireMethod === "showMessage" ? ShowMessageTimeout : Timeout;

		const Parameters =
			WireMethod === "webview.postMessage"
				? EncodeWebviewPostMessage(Arguments)
				: RelayParameters(Method, Arguments);

		const Body = Frame(
			EncodeRequest(
				ID,

				WireMethod,

				Buffer.from(
					JSON.stringify(Parameters),

					"utf8",
				),
			),
		);

		return new Promise((Resolve, Reject) => {
			let ConnectionInfo: ReturnType<typeof Connection>;

			try {
				const Record = RouteFromEnv();

				const Policy = PolicyOf(Record);

				if (Policy.Transport === "Disabled") {
					throw new Error(`Relay:Policy:Disabled:${Record.Route}`);
				}

				const { Host } = SplitAddress(Address);

				if (!AllowsPeer(Policy, Host)) {
					throw new Error(`Relay:Address:non_loopback:${Host}`);
				}

				if (Policy.RequireToken && !Token) {
					throw new Error(
						`Relay:Policy:Token:missing:${Record.Route}`,
					);
				}

				RequireTLS(Policy, Record.Route);

				ConnectionInfo = Connection(Address, Policy);
			} catch (Failure: any) {
				Reject(Failure);

				return;
			}

			const Client = AcquireSession(
				ConnectionInfo.URL,

				ConnectionInfo.Options,
			);

			let Settled = false;

			let Timer: ReturnType<typeof setTimeout> | undefined;

			let Request: http2.ClientHttp2Stream | undefined;

			let Fail: (Failure: Error) => void;

			let UnwatchSessionError: (() => void) | undefined;

			const OnSessionError = (Failure: Error): void => {
				Fail(new Error(`Relay:Connect:${Failure.message}`));
			};

			const Cleanup = (): void => {
				if (Timer) clearTimeout(Timer);

				UnwatchSessionError?.();

				UnwatchSessionError = undefined;
			};

			Fail = (Failure: Error): void => {
				if (Settled) return;

				Settled = true;

				Cleanup();

				try {
					Request?.close(http2.constants.NGHTTP2_CANCEL);
				} catch {}

				Reject(Failure);
			};

			Timer = setTimeout(() => {
				Fail(
					new Error(
						`Relay:Timeout:${Surface}/${Method}:${MethodTimeout}ms`,
					),
				);
			}, MethodTimeout);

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
				Request = Client.request(Headers);
			} catch (Failure) {
				Fail(
					new Error(
						`Relay:Stream:${Failure instanceof Error ? Failure.message : String(Failure)}`,
					),
				);

				return;
			}

			const Stream = Request;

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
				Fail(new Error(`Relay:Stream:${Failure.message}`));
			});

			Stream.on("end", () => {
				if (Settled) return;

				if (Status !== "0") {
					Fail(
						new Error(
							`Relay:Status:${Status}:${DecodegRPCMessage(Message) || "unknown"}`,
						),
					);

					return;
				}

				try {
					const Message = Unframe(Buffer.concat(Chunks));

					if (!Message) {
						Fail(new Error("Relay:Response:empty_frame"));

						return;
					}

					const Response = DecodeResponse(Message);

					if (Response.Error) {
						Fail(
							new Error(
								`Relay:Remote:${Response.Error.Code}:${Response.Error.Message}`,
							),
						);

						return;
					}

					const Text = Response.Result.toString("utf8").trim();

					let Value: unknown = undefined;

					if (Text.length > 0) {
						Value = JSON.parse(Text);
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
						clearTimeout(Timer);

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
};
