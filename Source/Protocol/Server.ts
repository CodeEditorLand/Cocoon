/**
 * # Cocoon/Source/Protocol/Server.ts: Vine gRPC server for Mountain -> Cocoon calls.
 *
 * @module Protocol/Server
 *
 * ## Contract
 *
 * - `Start() -> http2.Http2Server`: starts a cleartext HTTP/2 (`node:http2`)
 *   server bound to `127.0.0.1:${COCOON_GRPC_PORT || 50052}` so Mountain's Vine
 *   client can connect to sidecar `cocoon-main`. Calling `Start()` while a
 *   server is already active returns the active server.
 * - `Stop() -> Promise<void>`: destroys every open session and closes the
 *   active server; resolves once the server has closed (or immediately when no
 *   server is active).
 * - Implements the `Vine.CocoonService` paths Mountain calls:
 *   - `/Vine.CocoonService/ProcessMountainRequest`: unary `GenericRequest` ->
 *     `GenericResponse`; calls `HandleMountainRequest(Method, Parameters)` and
 *     encodes its returned JSON string into `GenericResponse.Result`.
 *   - `/Vine.CocoonService/SendMountainNotification`: unary
 *     `GenericNotification` -> `Empty`; calls
 *     `HandleMountainNotification(Method, Parameters)`.
 *   - `/Vine.CocoonService/CancelOperation`: unary `CancelOperationRequest` ->
 *     `Empty`; acknowledged as a no-op.
 *   - `/Vine.CocoonService/OpenChannelFromMountain`: bidirectional `Envelope`
 *     stream; dispatches embedded requests/notifications through the same
 *     exported handler boundaries and replies with response envelopes carrying
 *     the request identifier and channel id.
 *   - Any other path answers `grpc-status 12` (UNIMPLEMENTED).
 * - `MUST` validate the `x-vine-auth-token` metadata header against
 *   `VINE_AUTH_TOKEN` and answer trailers-only `grpc-status 16`
 *   (UNAUTHENTICATED) when it does not match (constant-time compare).
 * - `HandleMountainRequest`/`HandleMountainNotification` are exported handler
 *   boundaries; defaults throw explicit `GrpcError`s (`NOT_FOUND` /
 *   `UNIMPLEMENTED`) so unknown methods never hang. `SetMountainHandlers`
 *   replaces them.
 * - Reuses `Protocol/Relay`'s 5-byte gRPC `Frame`/`Unframe`, `DecodeRequest`,
 *   `EncodeResponse`, and `RelayTokenHeader`; proto3 varint/length-field
 *   helpers are copied locally for the notification/envelope messages Relay
 *   does not encode.
 * - `MUST` answer every stream with gRPC trailers (`grpc-status`, encoded
 *   `grpc-message`); nothing is left hanging without a status.
 *
 * ## Limits
 *
 * - Cleartext HTTP/2 only; TLS termination is Mountain's responsibility.
 * - When `VINE_AUTH_TOKEN` is unset or empty, the token check is skipped (the
 *   loopback listener accepts any caller). When set, a missing or mismatched
 *   header is rejected with UNAUTHENTICATED.
 * - `CancelOperation` does not abort in-flight handlers; it only acknowledges
 *   the cancellation request.
 * - Does not validate request parameters beyond framing/decoding; JSON
 *   interpretation belongs to the handler boundary.
 */

import * as http2 from "node:http2";

import {
	DecodeRequest,
	EncodeResponse,
	Frame,
	RelayTokenHeader,
	Unframe,
	type DecodedRequest,
} from "./Relay.js";

/** gRPC status codes used by the server. */
export const GrpcStatus = {
	Canceled: 1,

	Internal: 13,

	InvalidArgument: 3,

	NotFound: 5,

	Ok: 0,

	Unauthenticated: 16,

	Unimplemented: 12,

	Unknown: 2,
} as const;

/** Service path prefix for `Vine.CocoonService`. */
export const CocoonServicePath = "/Vine.CocoonService";

/** gRPC path for Mountain's generic request handler. */
export const ProcessMountainRequestPath = `${CocoonServicePath}/ProcessMountainRequest`;

/** gRPC path for Mountain's generic notification handler. */
export const SendMountainNotificationPath = `${CocoonServicePath}/SendMountainNotification`;

/** gRPC path for Mountain's cancellation request. */
export const CancelOperationPath = `${CocoonServicePath}/CancelOperation`;

/** gRPC path for Mountain's bidirectional channel. */
export const OpenChannelFromMountainPath = `${CocoonServicePath}/OpenChannelFromMountain`;

/** Explicit gRPC error carrying a status code and message. */
export class GrpcError extends Error {
	readonly Status: number;

	constructor(Status: number, Message: string) {
		super(Message);

		this.Name = "GrpcError";

		this.Status = Status;
	}
}

/** Handler boundary for `ProcessMountainRequest` (returns `Result` JSON text). */
export type MountainRequestHandler = (
	Method: string,

	Parameters: string,
) => Promise<string>;

/** Handler boundary for `SendMountainNotification`. */
export type MountainNotificationHandler = (
	Method: string,

	Parameters: string,
) => Promise<void> | void;

/** Default request handler: explicit NOT_FOUND instead of hanging. */
export let HandleMountainRequest: MountainRequestHandler = async (
	Method: string,
) => {
	throw new GrpcError(
		GrpcStatus.NotFound,

		`Cocoon:Server:UnmappedRequest:${Method}`,
	);
};

/** Default notification handler: explicit UNIMPLEMENTED instead of hanging. */
export let HandleMountainNotification: MountainNotificationHandler = async (
	Method: string,
) => {
	throw new GrpcError(
		GrpcStatus.Unimplemented,

		`Cocoon:Server:UnmappedNotification:${Method}`,
	);
};

/** Replaces the exported handler boundaries (request and/or notification). */
export function SetMountainHandlers(Handlers: {
	Request?: MountainRequestHandler;

	Notification?: MountainNotificationHandler;
}): void {
	if (Handlers.Request) {
		HandleMountainRequest = Handlers.Request;
	}

	if (Handlers.Notification) {
		HandleMountainNotification = Handlers.Notification;
	}
}

/** Decoded `Vine.GenericNotification`. */
export interface DecodedNotification {
	readonly Method: string;

	readonly Parameter: Buffer;
}

/** Decoded `Vine.CancelOperationRequest`. */
export interface DecodedCancelOperation {
	readonly RequestIdentifierToCancel: number;
}

/** Decoded `Vine.Envelope` (raw nested message bytes per arm). */
export interface DecodedEnvelope {
	readonly Notification?: Buffer;

	readonly Request?: Buffer;

	readonly Response?: Buffer;

	readonly Cancel?: Buffer;

	readonly ChannelId: number;
}

/** Encodes one proto3 varint (unsigned, up to 53-bit safe integers). */
function Varint(Value: number): Buffer {
	const Bytes: number[] = [];

	let Remaining = BigInt(Math.trunc(Value));

	if (Remaining < 0n) {
		Remaining = BigInt.asUintN(64, Remaining);
	}

	do {
		let Byte = Number(Remaining & 0x7fn);

		Remaining >>= 7n;

		if (Remaining > 0n) {
			Byte |= 0x80;
		}

		Bytes.push(Byte);
	} while (Remaining > 0n);

	return Buffer.from(Bytes);
}

/** Decodes one proto3 varint at `Offset`; returns `[value, nextOffset]`. */
function ReadVarint(
	Bytes: Buffer,

	Offset: number,
): [bigint, number] {
	let Result = 0n;

	let Shift = 0n;

	let Position = Offset;

	for (;;) {
		const Byte = Bytes[Position];

		if (Byte === undefined) {
			throw new Error("Server:Decode:truncated_varint");
		}

		Position += 1;

		Result |= BigInt(Byte & 0x7f) << Shift;

		if ((Byte & 0x80) === 0) {
			return [Result, Position];
		}

		Shift += 7n;

		if (Shift > 63n) {
			throw new Error("Server:Decode:varint_too_long");
		}
	}
}

/** Encodes one length-delimited (wire type 2) field. */
function LengthField(Field: number, Value: Buffer): Buffer {
	return Buffer.concat([
		Varint((Field << 3) | 2),

		Varint(Value.length),

		Value,
	]);
}

/** Encodes one varint (wire type 0) field. */
function VarintField(Field: number, Value: number): Buffer {
	return Buffer.concat([Varint((Field << 3) | 0), Varint(Value)]);
}

/** Decodes `Vine.GenericNotification`. */
export function DecodeNotification(Bytes: Buffer): DecodedNotification {
	let Method = "";

	let Parameter: Buffer = Buffer.alloc(0);

	let Position = 0;

	while (Position < Bytes.length) {
		const [Tag, Next] = ReadVarint(Bytes, Position);

		Position = Next;

		const Field = Number(Tag >> 3n);

		const Wire = Number(Tag & 7n);

		if (Wire === 0) {
			const [, After] = ReadVarint(Bytes, Position);

			Position = After;

			continue;
		}

		if (Wire !== 2) {
			throw new Error(`Server:Decode:notification_wire:${Wire}`);
		}

		const [Length, After] = ReadVarint(Bytes, Position);

		Position = After;

		const End = Position + Number(Length);

		if (End > Bytes.length) {
			throw new Error("Server:Decode:truncated_notification");
		}

		const Value = Bytes.subarray(Position, End);

		Position = End;

		if (Field === 1) {
			Method = Value.toString("utf8");
		} else if (Field === 2) {
			Parameter = Buffer.from(Value);
		}
	}

	return { Method, Parameter };
}

/** Decodes `Vine.CancelOperationRequest`. */
export function DecodeCancelOperation(Bytes: Buffer): DecodedCancelOperation {
	let RequestIdentifierToCancel = 0;

	let Position = 0;

	while (Position < Bytes.length) {
		const [Tag, Next] = ReadVarint(Bytes, Position);

		Position = Next;

		const Field = Number(Tag >> 3n);

		const Wire = Number(Tag & 7n);

		if (Wire === 0) {
			const [Value, After] = ReadVarint(Bytes, Position);

			Position = After;

			if (Field === 1) {
				RequestIdentifierToCancel = Number(Value);
			}

			continue;
		}

		if (Wire !== 2) {
			throw new Error(`Server:Decode:cancel_wire:${Wire}`);
		}

		const [Length, After] = ReadVarint(Bytes, Position);

		Position = After;

		const End = Position + Number(Length);

		if (End > Bytes.length) {
			throw new Error("Server:Decode:truncated_cancel");
		}

		Position = End;
	}

	return { RequestIdentifierToCancel };
}

/** Decodes `Vine.Envelope`. */
export function DecodeEnvelope(Bytes: Buffer): DecodedEnvelope {
	let Notification: Buffer | undefined;

	let Request: Buffer | undefined;

	let Response: Buffer | undefined;

	let Cancel: Buffer | undefined;

	let ChannelId = 0;

	let Position = 0;

	while (Position < Bytes.length) {
		const [Tag, Next] = ReadVarint(Bytes, Position);

		Position = Next;

		const Field = Number(Tag >> 3n);

		const Wire = Number(Tag & 7n);

		if (Wire === 0) {
			const [Value, After] = ReadVarint(Bytes, Position);

			Position = After;

			if (Field === 5) {
				ChannelId = Number(Value);
			}

			continue;
		}

		if (Wire !== 2) {
			throw new Error(`Server:Decode:envelope_wire:${Wire}`);
		}

		const [Length, After] = ReadVarint(Bytes, Position);

		Position = After;

		const End = Position + Number(Length);

		if (End > Bytes.length) {
			throw new Error("Server:Decode:truncated_envelope");
		}

		const Value = Buffer.from(Bytes.subarray(Position, End));

		Position = End;

		if (Field === 1) {
			Notification = Value;
		} else if (Field === 2) {
			Request = Value;
		} else if (Field === 3) {
			Response = Value;
		} else if (Field === 4) {
			Cancel = Value;
		}
	}

	return { Cancel, ChannelId, Notification, Request, Response };
}

/** Encodes an `Envelope` carrying a `GenericResponse` (field 3). */
export function EncodeEnvelopeResponse(
	Response: Buffer,

	ChannelId: number,
): Buffer {
	const Parts: Buffer[] = [LengthField(3, Response)];

	if (ChannelId !== 0) {
		Parts.push(VarintField(5, ChannelId));
	}

	return Buffer.concat(Parts);
}

/** Parses the configured listen port or throws on an invalid value. */
function PortNumber(): number {
	const Raw = process.env["COCOON_GRPC_PORT"]?.trim();

	if (!Raw) {
		return 50052;
	}

	const Port = Number(Raw);

	if (!Number.isInteger(Port) || Port < 0 || Port > 65535) {
		throw new Error(`Cocoon:Server:Port:Invalid:${Raw}`);
	}

	return Port;
}

/** Constant-time comparison of the Vine auth token header. */
function Authorized(Headers: http2.IncomingHttpHeaders): boolean {
	const Expected = process.env["VINE_AUTH_TOKEN"]?.trim();

	if (!Expected) {
		return true;
	}

	const Raw = Headers[RelayTokenHeader];

	const Provided = Array.isArray(Raw) ? Raw[0] : Raw;

	if (typeof Provided !== "string" || Provided.length !== Expected.length) {
		return false;
	}

	let Difference = 0;

	for (let Index = 0; Index < Expected.length; Index += 1) {
		Difference |= Provided.charCodeAt(Index) ^ Expected.charCodeAt(Index);
	}

	return Difference === 0;
}

/** Maps a thrown value to a gRPC status code. */
function StatusOf(Failure: unknown): number {
	if (Failure instanceof GrpcError) {
		return Failure.Status;
	}

	return GrpcStatus.Internal;
}

/** Maps a thrown value to a gRPC error message. */
function MessageOf(Failure: unknown): string {
	if (Failure instanceof Error) {
		return Failure.message;
	}

	return String(Failure);
}

/** Answers with a trailers-only gRPC error response. */
function SendTrailersOnly(
	Stream: http2.ServerHttp2Stream,

	Status: number,

	Message: string,
): void {
	if (Stream.destroyed || Stream.closed) {
		return;
	}

	try {
		Stream.respond(
			{
				":status": 200,

				"content-type": "application/grpc",

				"grpc-message": encodeURIComponent(Message),

				"grpc-status": String(Status),
			},

			{ endStream: true },
		);
	} catch {}
}

/** Sends one framed unary message followed by gRPC trailers. */
function SendUnary(
	Stream: http2.ServerHttp2Stream,

	Payload: Buffer,

	Status: number = GrpcStatus.Ok,

	Message: string = "",
): void {
	if (Stream.destroyed || Stream.closed) {
		return;
	}

	const Trailers: http2.OutgoingHttpHeaders = {
		"grpc-status": String(Status),
	};

	if (Message) {
		Trailers["grpc-message"] = encodeURIComponent(Message);
	}

	try {
		Stream.respond(
			{ ":status": 200, "content-type": "application/grpc" },

			{ waitForTrailers: true },
		);

		Stream.on("wantTrailers", () => {
			try {
				Stream.sendTrailers(Trailers);
			} catch {}
		});

		Stream.end(Frame(Payload));
	} catch {}
}

/** Buffers the full request body of a unary stream. */
function ReadBody(Stream: http2.ServerHttp2Stream): Promise<Buffer> {
	return new Promise((Resolve, Reject) => {
		const Chunks: Buffer[] = [];

		let Settled = false;

		const Finish = (Failure?: unknown): void => {
			if (Settled) {
				return;
			}

			Settled = true;

			if (Failure !== undefined) {
				Reject(Failure);

				return;
			}

			Resolve(Buffer.concat(Chunks));
		};

		Stream.on("data", (Chunk: Buffer | string) => {
			Chunks.push(
				typeof Chunk === "string"
					? Buffer.from(Chunk)
					: Buffer.from(Chunk),
			);
		});

		Stream.on("end", () => Finish());

		Stream.on("error", (Failure: Error) => Finish(Failure));

		Stream.on("aborted", () =>
			Finish(new GrpcError(GrpcStatus.Canceled, "Cocoon:Server:Aborted")),
		);

		Stream.on("close", () => {
			if (!Stream.complete) {
				Finish(
					new GrpcError(GrpcStatus.Canceled, "Cocoon:Server:Closed"),
				);
			}
		});
	});
}

/** Extracts every complete gRPC frame from a stream buffer. */
function DrainFrames(Buffer: Buffer): { Messages: Buffer[]; Rest: Buffer } {
	const Messages: Buffer[] = [];

	let Offset = 0;

	while (Buffer.length - Offset >= 5) {
		const Length = Buffer.readUInt32BE(Offset + 1);

		if (Buffer.length - Offset < 5 + Length) {
			break;
		}

		const Message = Unframe(Buffer.subarray(Offset, Offset + 5 + Length));

		if (Message) {
			Messages.push(Buffer.from(Message));
		}

		Offset += 5 + Length;
	}

	return {
		Messages,

		Rest: Buffer.from(Buffer.subarray(Offset)),
	};
}

/** Handles `ProcessMountainRequest` (unary GenericRequest). */
async function HandleProcessRequest(
	Stream: http2.ServerHttp2Stream,
): Promise<void> {
	let Decoded: DecodedRequest;

	try {
		const Body = await ReadBody(Stream);

		const Message = Unframe(Body);

		if (!Message) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				"Cocoon:Server:EmptyRequest",
			);
		}

		Decoded = DecodeRequest(Message);
	} catch (Failure: unknown) {
		SendTrailersOnly(Stream, StatusOf(Failure), MessageOf(Failure));

		return;
	}

	try {
		const Result = await HandleMountainRequest(
			Decoded.Method,

			Decoded.Parameter.toString("utf8"),
		);

		const Payload = EncodeResponse(
			Decoded.RequestIdentifier,

			Buffer.from(Result ?? "", "utf8"),
		);

		SendUnary(Stream, Payload);
	} catch (Failure: unknown) {
		const Status = StatusOf(Failure);

		const Message = MessageOf(Failure);

		const Payload = EncodeResponse(
			Decoded.RequestIdentifier,

			Buffer.alloc(0),

			{ Code: Status, Message },
		);

		SendUnary(Stream, Payload, Status, Message);
	}
}

/** Handles `SendMountainNotification` (unary GenericNotification). */
async function HandleSendNotification(
	Stream: http2.ServerHttp2Stream,
): Promise<void> {
	let Decoded: DecodedNotification;

	try {
		const Body = await ReadBody(Stream);

		const Message = Unframe(Body);

		if (!Message) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				"Cocoon:Server:EmptyNotification",
			);
		}

		Decoded = DecodeNotification(Message);
	} catch (Failure: unknown) {
		SendTrailersOnly(Stream, StatusOf(Failure), MessageOf(Failure));

		return;
	}

	try {
		await HandleMountainNotification(
			Decoded.Method,

			Decoded.Parameter.toString("utf8"),
		);

		SendUnary(Stream, Buffer.alloc(0));
	} catch (Failure: unknown) {
		SendTrailersOnly(Stream, StatusOf(Failure), MessageOf(Failure));
	}
}

/** Handles `CancelOperation` (unary CancelOperationRequest -> Empty). */
async function HandleCancelOperation(
	Stream: http2.ServerHttp2Stream,
): Promise<void> {
	try {
		const Body = await ReadBody(Stream);

		const Message = Unframe(Body);

		if (Message && Message.length > 0) {
			DecodeCancelOperation(Message);
		}

		SendUnary(Stream, Buffer.alloc(0));
	} catch (Failure: unknown) {
		SendTrailersOnly(Stream, StatusOf(Failure), MessageOf(Failure));
	}
}

/** Dispatches one Envelope frame received on `OpenChannelFromMountain`. */
async function DispatchEnvelope(
	Stream: http2.ServerHttp2Stream,

	Bytes: Buffer,
): Promise<void> {
	const Envelope = DecodeEnvelope(Bytes);

	if (Envelope.Request) {
		let Request: DecodedRequest;

		try {
			Request = DecodeRequest(Envelope.Request);
		} catch (Failure: unknown) {
			console.error(
				"[cocoon] channel request decode failed:",

				MessageOf(Failure),
			);

			return;
		}

		let Result: Buffer = Buffer.alloc(0);

		let Remote: { Code: number; Message: string } | undefined;

		try {
			const Text = await HandleMountainRequest(
				Request.Method,

				Request.Parameter.toString("utf8"),
			);

			Result = Buffer.from(Text ?? "", "utf8");
		} catch (Failure: unknown) {
			Remote = {
				Code: StatusOf(Failure),

				Message: MessageOf(Failure),
			};
		}

		const Response = EncodeResponse(
			Request.RequestIdentifier,

			Result,

			Remote,
		);

		SendEnvelope(Stream, Response, Envelope.ChannelId);

		return;
	}

	if (Envelope.Notification) {
		try {
			const Notification = DecodeNotification(Envelope.Notification);

			await HandleMountainNotification(
				Notification.Method,

				Notification.Parameter.toString("utf8"),
			);
		} catch (Failure: unknown) {
			console.error(
				"[cocoon] channel notification failed:",

				MessageOf(Failure),
			);
		}
	}
}

/** Writes one framed response `Envelope` on the open channel stream. */
function SendEnvelope(
	Stream: http2.ServerHttp2Stream,

	Response: Buffer,

	ChannelId: number,
): void {
	if (Stream.destroyed || Stream.closed) {
		return;
	}

	try {
		Stream.write(Frame(EncodeEnvelopeResponse(Response, ChannelId)));
	} catch {}
}

/** Handles `OpenChannelFromMountain` (bidirectional Envelope stream). */
async function HandleOpenChannel(
	Stream: http2.ServerHttp2Stream,
): Promise<void> {
	try {
		Stream.respond(
			{ ":status": 200, "content-type": "application/grpc" },

			{ waitForTrailers: true },
		);

		Stream.on("wantTrailers", () => {
			try {
				Stream.sendTrailers({ "grpc-status": "0" });
			} catch {}
		});
	} catch {
		return;
	}

	let Pending: Buffer = Buffer.alloc(0);

	let Chain: Promise<void> = Promise.resolve();

	Stream.on("data", (Chunk: Buffer | string) => {
		Pending = Buffer.concat([
			Pending,

			typeof Chunk === "string" ? Buffer.from(Chunk) : Buffer.from(Chunk),
		]);

		let Drained: { Messages: Buffer[]; Rest: Buffer };

		try {
			Drained = DrainFrames(Pending);
		} catch {
			try {
				Stream.close(http2.constants.NGHTTP2_PROTOCOL_ERROR);
			} catch {}

			return;
		}

		Pending = Drained.Rest;

		for (const Message of Drained.Messages) {
			Chain = Chain.then(() =>
				DispatchEnvelope(Stream, Message).catch((Failure: unknown) => {
					console.error(
						"[cocoon] channel dispatch failed:",

						MessageOf(Failure),
					);
				}),
			);
		}
	});

	Stream.on("end", () => {
		Chain.finally(() => {
			try {
				Stream.end();
			} catch {}
		});
	});

	Stream.on("error", () => {});
}

/** Routes one HTTP/2 stream by path after auth validation. */
async function HandleStream(
	Stream: http2.ServerHttp2Stream,

	Headers: http2.IncomingHttpHeaders,
): Promise<void> {
	Stream.on("error", () => {});

	const Path = typeof Headers[":path"] === "string" ? Headers[":path"] : "";

	if (!Authorized(Headers)) {
		SendTrailersOnly(
			Stream,

			GrpcStatus.Unauthenticated,

			`Cocoon:Server:Unauthenticated:${Path}`,
		);

		return;
	}

	switch (Path) {
		case ProcessMountainRequestPath:
			await HandleProcessRequest(Stream);

			return;

		case SendMountainNotificationPath:
			await HandleSendNotification(Stream);

			return;

		case CancelOperationPath:
			await HandleCancelOperation(Stream);

			return;

		case OpenChannelFromMountainPath:
			await HandleOpenChannel(Stream);

			return;

		default:
			SendTrailersOnly(
				Stream,

				GrpcStatus.Unimplemented,

				`Cocoon:Server:UnknownMethod:${Path}`,
			);
	}
}

let Active: http2.Http2Server | undefined;

const Sessions = new Set<http2.ServerHttp2Session>();

/**
 * Starts the Cocoon Vine gRPC server on `127.0.0.1:${COCOON_GRPC_PORT || 50052}`.
 * Returns the active server (starting it if necessary).
 */
export function Start(): http2.Http2Server {
	if (Active) {
		return Active;
	}

	const Port = PortNumber();

	const Server = http2.createServer();

	Server.on("session", (Session: http2.ServerHttp2Session) => {
		Sessions.add(Session);

		Session.on("close", () => Sessions.delete(Session));

		Session.on("error", () => Sessions.delete(Session));
	});

	Server.on(
		"stream",

		(
			Stream: http2.ServerHttp2Stream,

			Headers: http2.IncomingHttpHeaders,
		) => {
			HandleStream(Stream, Headers).catch((Failure: unknown) => {
				SendTrailersOnly(
					Stream,

					StatusOf(Failure),

					MessageOf(Failure),
				);
			});
		},
	);

	Server.on("error", (Failure: Error) => {
		console.error("[cocoon] gRPC server error:", Failure.message);
	});

	Server.listen(Port, "127.0.0.1", () => {
		console.log(
			`[cocoon] Vine gRPC server listening on 127.0.0.1:${Port} (cocoon-main)`,
		);
	});

	Active = Server;

	return Server;
}

/**
 * Stops the active Cocoon Vine gRPC server: destroys open sessions, closes the
 * listener, and resolves when closed.
 */
export function Stop(): Promise<void> {
	const Server = Active;

	Active = undefined;

	for (const Session of Sessions) {
		try {
			Session.destroy();
		} catch {}
	}

	Sessions.clear();

	if (!Server) {
		return Promise.resolve();
	}

	return new Promise<void>((Resolve) => {
		try {
			Server.close(() => Resolve());
		} catch {
			Resolve();
		}
	});
}
