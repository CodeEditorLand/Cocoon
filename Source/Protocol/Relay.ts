/**
 * # Cocoon/Source/Protocol/Relay.ts: Mountain/Vine Relay transport boundary.
 *
 * @module Protocol/Relay
 *
 * ## Contract
 *
 * - `RelayAddress() -> string`: loopback `host:port` of Mountain's Vine gRPC
 *   server: `LAND_MOUNTAIN_GRPC` when set (full `host:port` or URL), else
 *   `MOUNTAIN_GRPC_HOST` (default `127.0.0.1`) + `MOUNTAIN_GRPC_PORT` (default
 *   `50051`, the value Mountain passes to the Cocoon child environment).
 * - `RelayMethod(Surface, Method) -> string`: wire method name for one
 *   `MainThread*Shape/$method` call: dialog methods map to the Mountain
 *   `GenericRequest` names (`$showOpenDialog` -> `UserInterface.ShowOpenDialog`,
 *   `$showSaveDialog` -> `UserInterface.ShowSaveDialog`, `$showInputBox` ->
 *   `UserInterface.ShowInputBox`); every other method strips the leading `$`
 *   (`$executeCommand` -> `executeCommand`).
 * - `EncodeRequest`/`EncodeResponse`/`DecodeResponse`: minimal proto3 codec for
 *   `Vine.GenericRequest { RequestIdentifier, Method, Parameter }` and
 *   `Vine.GenericResponse { RequestIdentifier, Result, error { Code, Message,
 *   Data } }` (wire types 0/2 only; no generated protobuf runtime).
 * - `Frame(Bytes) -> Buffer` / `Unframe(Bytes) -> Buffer | undefined`: gRPC
 *   length-prefixed framing (5-byte header, uncompressed flag 0).
 * - `CreateRelay(Options?) -> RelayHook`: returns the hook passed to
 *   `RegisterMainContext`; each `Relay` call opens an HTTP/2 session to
 *   `http://<RelayAddress()>` (or `https://` when `MOUNTAIN_ENABLE_TLS` is
 *   truthy), POSTs `/Vine.CocoonService/ProcessMountainRequest` with
 *   `content-type: application/grpc`, `te: trailers` and the per-session
 *   `x-vine-auth-token` metadata from `VINE_AUTH_TOKEN`, and resolves the JSON
 *   `Result` bytes. A Mountain error frame (`RPCError`), a non-zero
 *   `grpc-status` trailer, a connect error or a timeout rejects with an explicit
 *   `Relay:<kind>:<detail>` error; nothing answers a silent success.
 * - `MUST` connect only to loopback addresses; a non-loopback address is
 *   refused before any socket opens.
 *
 * ## Limits
 *
 * - Mountain's `ProcessMountainRequest` generic route table covers a subset of
 *   methods (fs, commands, dialogs, window, workspace, secrets, hierarchy);
 *   an unmapped Relay method receives Mountain's explicit `-32601` error frame
 *   and rejects here - it is not silently dropped.
 * - Does not implement the bidirectional `OpenChannelFromMountain` stream or
 *   the unwired generated `ExtHostRPC` service; unary generic requests only.
 * - TLS uses `MOUNTAIN_TLS_CA` when set; without a CA, loopback certificates
 *   are accepted without verification (`rejectUnauthorized: false`).
 */

import fs from "node:fs";
import * as http2 from "node:http2";

/** Hook signature consumed by `RegisterMainContext`. */
export type RelayHook = (
	Surface: string,
	Method: string,
	Arguments: any[],
) => any;

/** Transport options for `CreateRelay` (defaults read from the environment). */
export interface RelayOptions {
	readonly Address?: string;
	readonly Token?: string;
	readonly Timeout?: number;
}

/** gRPC path for Mountain's generic request handler. */
export const RelayPath = "/Vine.CocoonService/ProcessMountainRequest";

/** gRPC metadata key carrying the Vine per-session token. */
export const RelayTokenHeader = "x-vine-auth-token";

/** Environment variable enabling TLS on the Vine server. */
const TlsEnv = "MOUNTAIN_ENABLE_TLS";

let Counter = 0;

/** Whether a host is loopback (`127.0.0.1`, `localhost`, `[::1]`, `::1`). */
function IsLoopback(Host: string): boolean {
	const Bare = Host.replace(/^\[|\]$/g, "").toLowerCase();

	return (
		Bare === "127.0.0.1" ||
		Bare === "localhost" ||
		Bare === "::1" ||
		Bare.startsWith("127.")
	);
}

/** Splits `host:port` or `http(s)://host:port` into host and port. */
function SplitAddress(Address: string): { Host: string; Port: number } {
	const Clean = Address.replace(/^https?:\/\//, "").replace(/\/$/, "");

	const Match = /^\[([^\]]+)\]:(\d+)$/.exec(Clean);

	if (Match) {
		return { Host: Match[1]!, Port: Number(Match[2]) };
	}

	const Index = Clean.lastIndexOf(":");

	if (Index < 0) {
		throw new Error(`Relay:Address:missing_port:${Address}`);
	}

	return {
		Host: Clean.slice(0, Index),

		Port: Number(Clean.slice(Index + 1)),
	};
}

/** Loopback `host:port` of Mountain's Vine gRPC server. */
export function RelayAddress(): string {
	const Full = process.env["LAND_MOUNTAIN_GRPC"]?.trim();

	if (Full && Full.length > 0) {
		return Full.replace(/^https?:\/\//, "").replace(/\/$/, "");
	}

	const Host = process.env["MOUNTAIN_GRPC_HOST"]?.trim() || "127.0.0.1";

	const Port = process.env["MOUNTAIN_GRPC_PORT"]?.trim() || "50051";

	return `${Host}:${Port}`;
}

/** Wire method name for one `MainThread*Shape/$method` Relay call. */
export function RelayMethod(_Surface: string, Method: string): string {
	switch (Method) {
		case "$showOpenDialog":
			return "UserInterface.ShowOpenDialog";

		case "$showSaveDialog":
			return "UserInterface.ShowSaveDialog";

		case "$showInputBox":
			return "UserInterface.ShowInputBox";

		default:
			return Method.startsWith("$") ? Method.slice(1) : Method;
	}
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
			throw new Error("Relay:Decode:truncated_varint");
		}

		Position += 1;

		Result |= BigInt(Byte & 0x7f) << Shift;

		if ((Byte & 0x80) === 0) {
			return [Result, Position];
		}

		Shift += 7n;

		if (Shift > 63n) {
			throw new Error("Relay:Decode:varint_too_long");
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

/** Encodes `Vine.GenericRequest`. */
export function EncodeRequest(
	RequestIdentifier: number,
	Method: string,
	Parameter: Buffer,
): Buffer {
	return Buffer.concat([
		VarintField(1, RequestIdentifier),
		LengthField(2, Buffer.from(Method, "utf8")),
		LengthField(3, Parameter),
	]);
}

/** Decoded `Vine.GenericRequest`. */
export interface DecodedRequest {
	readonly RequestIdentifier: number;
	readonly Method: string;
	readonly Parameter: Buffer;
}

/** Decodes `Vine.GenericRequest` (used by tests and the wire contract). */
export function DecodeRequest(Bytes: Buffer): DecodedRequest {
	let RequestIdentifier = 0;

	let Method = "";

	let Parameter: Buffer = Buffer.alloc(0);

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
				RequestIdentifier = Number(Value);
			}

			continue;
		}

		if (Wire !== 2) {
			throw new Error(`Relay:Decode:wire:${Wire}`);
		}

		const [Length, After] = ReadVarint(Bytes, Position);

		Position = After;

		const End = Position + Number(Length);

		if (End > Bytes.length) {
			throw new Error("Relay:Decode:truncated_field");
		}

		const Value = Bytes.subarray(Position, End);

		Position = End;

		if (Field === 2) {
			Method = Value.toString("utf8");
		} else if (Field === 3) {
			Parameter = Buffer.from(Value);
		}
	}

	return { Method, Parameter, RequestIdentifier };
}

/** Encodes `Vine.GenericResponse` (used by tests and the wire contract). */
export function EncodeResponse(
	RequestIdentifier: number,
	Result: Buffer,
	Error?: { Code: number; Message: string; Data?: Buffer },
): Buffer {
	const Parts: Buffer[] = [
		VarintField(1, RequestIdentifier),
		LengthField(2, Result),
	];

	if (Error) {
		Parts.push(
			LengthField(
				3,

				Buffer.concat([
					VarintField(1, Error.Code),

					LengthField(2, Buffer.from(Error.Message, "utf8")),

					LengthField(3, Error.Data ?? Buffer.alloc(0)),
				]),
			),
		);
	}

	return Buffer.concat(Parts);
}

/** Decoded `Vine.GenericResponse`. */
export interface DecodedResponse {
	readonly RequestIdentifier: number;
	readonly Result: Buffer;
	readonly Error?: {
		readonly Code: number;
		readonly Message: string;
		readonly Data: Buffer;
	};
}

/** Decodes `Vine.GenericResponse`. */
export function DecodeResponse(Bytes: Buffer): DecodedResponse {
	let RequestIdentifier = 0;

	let Result: Buffer = Buffer.alloc(0);

	let Remote: DecodedResponse["Error"];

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
				RequestIdentifier = Number(Value);
			}

			continue;
		}

		if (Wire !== 2) {
			throw new Error(`Relay:Decode:wire:${Wire}`);
		}

		const [Length, After] = ReadVarint(Bytes, Position);

		Position = After;

		const End = Position + Number(Length);

		if (End > Bytes.length) {
			throw new Error("Relay:Decode:truncated_field");
		}

		const Value = Bytes.subarray(Position, End);

		Position = End;

		if (Field === 2) {
			Result = Buffer.from(Value);
		} else if (Field === 3) {
			let Inner = 0;

			let Code = 0;

			let Message = "";

			let Data: Buffer = Buffer.alloc(0);

			while (Inner < Value.length) {
				const [InnerTag, InnerNext] = ReadVarint(Value, Inner);

				Inner = InnerNext;

				const InnerField = Number(InnerTag >> 3n);

				const InnerWire = Number(InnerTag & 7n);

				if (InnerWire === 0) {
					const [InnerValue, InnerAfter] = ReadVarint(
						Value,
						Inner,
					);

					Inner = InnerAfter;

					if (InnerField === 1) {
						Code = Number(BigInt.asIntN(32, InnerValue));
					}

					continue;
				}

				if (InnerWire !== 2) {
					throw new Error(
						`Relay:Decode:error_wire:${InnerWire}`,
					);
				}

				const [InnerLength, InnerAfter] = ReadVarint(
					Value,
					Inner,
				);

				Inner = InnerAfter;

				const InnerEnd = Inner + Number(InnerLength);

				if (InnerEnd > Value.length) {
					throw new Error("Relay:Decode:truncated_error");
				}

				const InnerValue = Value.subarray(Inner, InnerEnd);

				Inner = InnerEnd;

				if (InnerField === 2) {
					Message = InnerValue.toString("utf8");
				} else if (InnerField === 3) {
					Data = Buffer.from(InnerValue);
				}
			}

			Remote = { Code, Data, Message };
		}
	}

	return Remote
		? { Error: Remote, RequestIdentifier, Result }
		: { RequestIdentifier, Result };
}

/** Wraps one message in the gRPC 5-byte length-prefixed frame. */
export function Frame(Bytes: Buffer): Buffer {
	const Header = Buffer.alloc(5);

	Header[0] = 0;

	Header.writeUInt32BE(Bytes.length, 1);

	return Buffer.concat([Header, Bytes]);
}

/** Extracts the first uncompressed message from a gRPC frame stream. */
export function Unframe(Bytes: Buffer): Buffer | undefined {
	if (Bytes.length < 5) {
		return undefined;
	}

	if (Bytes[0] !== 0) {
		throw new Error("Relay:Frame:compressed_unsupported");
	}

	const Length = Bytes.readUInt32BE(1);

	if (Bytes.length < 5 + Length) {
		return undefined;
	}

	return Bytes.subarray(5, 5 + Length);
}

/** Builds the HTTP/2 session URL and TLS options for the loopback address. */
function Connection(
	Address: string,
): {
	Url: string;
	Options: http2.SecureClientSessionOptions | undefined;
} {
	const { Host, Port } = SplitAddress(Address);

	if (!IsLoopback(Host)) {
		throw new Error(`Relay:Address:non_loopback:${Host}`);
	}

	const Enabled = /^(1|true|yes|on)$/i.test(
		process.env[TlsEnv]?.trim() ?? "",
	);

	const Formatted = Host.includes(":") ? `[${Host}]` : Host;

	if (!Enabled) {
		return { Options: undefined, Url: `http://${Formatted}:${Port}` };
	}

	const CaPath = process.env["MOUNTAIN_TLS_CA"]?.trim();

	const Ca =
		CaPath && fs.existsSync(CaPath)
			? fs.readFileSync(CaPath)
			: undefined;

	return {
		Options: Ca
			? { ca: Ca, rejectUnauthorized: true }
			: { rejectUnauthorized: false },

		Url: `https://${Formatted}:${Port}`,
	};
}

/** Decodes a percent-encoded gRPC trailer message. */
function GrpcMessage(Value: string | undefined): string {
	if (!Value) return "";

	try {
		return decodeURIComponent(Value);
	} catch {
		return Value;
	}
}

/**
 * Creates the Relay hook that forwards `MainThread*Shape` `Relay` calls to
 * Mountain's `Vine.CocoonService/ProcessMountainRequest` over loopback gRPC.
 */
export function CreateRelay(Options: RelayOptions = {}): RelayHook {
	const Timeout = Options.Timeout ?? 5000;

	return (Surface: string, Method: string, Arguments: any[]) => {
		const Id = ++Counter;

		const Address = Options.Address ?? RelayAddress();

		const Token = Options.Token ?? process.env["VINE_AUTH_TOKEN"]?.trim();

		const WireMethod = RelayMethod(Surface, Method);

		const Parameter = Buffer.from(
			JSON.stringify(Arguments ?? []),

			"utf8",
		);

		const Body = Frame(EncodeRequest(Id, WireMethod, Parameter));

		return new Promise((Resolve, Reject) => {
			let ConnectionInfo: ReturnType<typeof Connection>;

			try {
				ConnectionInfo = Connection(Address);
			} catch (Failure: any) {
				Reject(Failure);

				return;
			}

			const Client = http2.connect(
				ConnectionInfo.Url,
				ConnectionInfo.Options,
			);

			let Settled = false;

			const Fail = (Failure: Error): void => {
				if (Settled) return;

				Settled = true;

				try {
					Client.destroy();
				} catch {}

				Reject(Failure);
			};

			const Timer = setTimeout(() => {
				Fail(
					new Error(
						`Relay:Timeout:${Surface}/${Method}:${Timeout}ms`,
					),
				);
			}, Timeout);

			Client.on("error", (Failure: Error) => {
				clearTimeout(Timer);

				Fail(new Error(`Relay:Connect:${Failure.message}`));
			});

			const Headers: Record<string, string> = {
				":method": "POST",

				":path": RelayPath,

				"content-type": "application/grpc",

				te: "trailers",
			};

			if (Token) {
				Headers[RelayTokenHeader] = Token;
			}

			const Request = Client.request(Headers);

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

			Request.on("response", (ResponseHeaders: Record<string, any>) => {
				ReadStatus(ResponseHeaders);
			});

			Request.on("data", (Chunk: Buffer | string) => {
				Chunks.push(
					typeof Chunk === "string"
						? Buffer.from(Chunk)
						: Buffer.from(Chunk),
				);
			});

			Request.on("trailers", (Trailers: Record<string, any>) => {
				ReadStatus(Trailers);
			});

			Request.on("error", (Failure: Error) => {
				clearTimeout(Timer);

				Fail(new Error(`Relay:Stream:${Failure.message}`));
			});

			Request.on("end", () => {
				clearTimeout(Timer);

				if (Settled) return;

				if (Status !== "0") {
					Fail(
						new Error(
							`Relay:Status:${Status}:${GrpcMessage(Message) || "unknown"}`,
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

					Settled = true;

					try {
						Client.close();
					} catch {}

					Resolve(Value);
				} catch (Failure: any) {
					Fail(
						Failure instanceof Error
							? Failure
							: new Error(String(Failure)),
					);
				}
			});

			Request.end(Body);
		});
	};
}
