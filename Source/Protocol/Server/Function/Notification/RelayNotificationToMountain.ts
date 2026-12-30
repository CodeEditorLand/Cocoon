/**
 * # Cocoon/Source/Protocol/Server/Function/Notification/RelayNotificationToMountain.ts: sends one `GenericNotification` to Mountain.
 *
 * @module Protocol/Server/Function/Notification/RelayNotificationToMountain
 */

import fs from "node:fs";

import * as http2 from "node:http2";

import { ResolveOperationClass } from "@codeeditorland/common/Generated/DecisionPolicy/DecisionPolicy.js";

import {
	ReadMountainTLSCertificateAuthority,
	ReadVineAuthToken,
} from "@codeeditorland/common/Generated/EnvironmentRegistry/Cocoon.js";

import {
	ScheduleTimeout,
	SystemClock,
	type Clock,
	type Timer,
} from "@codeeditorland/common/Target/Function/Clock.js";

import { DecodegRPCMessage } from "@codeeditorland/wind/Target/Transport/Codec.js";

import AllowsPeer from "../../../../Configuration/Route/Function/AllowsPeer.js";

import PolicyOf from "../../../../Configuration/Route/Function/PolicyOf.js";

import RouteFromEnv from "../../../../Configuration/Route/Function/RouteFromEnv.js";

import TLSEnabled from "../../../../Configuration/Route/Function/TLSEnabled.js";

import TLSEnv from "../../../../Configuration/Route/Value/TLSEnv.js";

import RelayAddress from "../../../Relay/Function/Address/RelayAddress.js";

import SplitAddress from "../../../Relay/Function/Address/SplitAddress.js";

import Frame from "../../../Relay/Function/Codec/Frame.js";

import AcquireSession, {
	WatchSessionError,
} from "../../../Relay/Function/Transport/AcquireSession.js";

import RelayTokenHeader from "../../../Relay/Value/RelayTokenHeader.js";

import MountainNotificationPath from "../../Value/MountainNotificationPath.js";

import EncodeNotification from "./EncodeNotification.js";

/**
 * Sends one `GenericNotification` to Mountain's
 * `Vine.MountainService/SendCocoonNotification` using the Relay HTTP/2 client
 * pattern and route policy.
 */
export default async (
	Method: string,

	Parameter: Buffer,

	Clock: Clock = SystemClock,
): Promise<void> => {
	const Record = RouteFromEnv();

	const Policy = PolicyOf(Record);

	if (Policy.Transport === "Disabled") {
		throw new Error(`Relay:Policy:Disabled:${Record.Route}`);
	}

	const { Host, Port } = SplitAddress(RelayAddress());

	if (!AllowsPeer(Policy, Host)) {
		throw new Error(`Relay:Address:non_loopback:${Host}`);
	}

	const Token = ReadVineAuthToken()?.trim();

	if (Policy.RequireToken && !Token) {
		throw new Error(`Relay:Policy:Token:missing:${Record.Route}`);
	}

	const Enabled = TLSEnabled();

	if (Policy.TLS === "Required") {
		if (!Enabled) {
			throw new Error(
				`Relay:Policy:TLSRequired:${Record.Route}:set ${TLSEnv} to enable it`,
			);
		}

		if (Policy.Transport === "Remote") {
			const CaPath = ReadMountainTLSCertificateAuthority()?.trim();

			if (!CaPath) {
				throw new Error(
					`Relay:Policy:CaMissing:${Record.Route}:MOUNTAIN_TLS_CA`,
				);
			}

			try {
				fs.accessSync(CaPath, fs.constants.R_OK);
			} catch {
				throw new Error(`Relay:Policy:CaUnreadable:${CaPath}`);
			}
		}
	}

	const Formatted = Host.includes(":") ? `[${Host}]` : Host;

	let URL = `http://${Formatted}:${Port}`;

	let Options: http2.SecureClientSessionOptions | undefined;

	if (Enabled) {
		const CaPath = ReadMountainTLSCertificateAuthority()?.trim();

		let Ca: Buffer | undefined;

		if (CaPath) {
			try {
				Ca = fs.readFileSync(CaPath);
			} catch {
				throw new Error(`Relay:Policy:CaUnreadable:${CaPath}`);
			}
		}

		if (Policy.TLS === "Required" && !Ca) {
			throw new Error(
				`Relay:Policy:CaMissing:${Policy.Transport}:MOUNTAIN_TLS_CA`,
			);
		}

		Options = Ca
			? { ca: Ca, rejectUnauthorized: true }
			: { rejectUnauthorized: false };

		URL = `https://${Formatted}:${Port}`;
	}

	const Body = Frame(EncodeNotification(Method, Parameter));

	const Timeout =
		ResolveOperationClass("Rpc.Notification").TimeoutMilliseconds;

	await new Promise<void>((Resolve, Reject) => {
		const Client = AcquireSession(URL, Options);

		let Settled = false;

		let Timer: Timer | undefined;

		let Request: http2.ClientHttp2Stream | undefined;

		let Fail: (Failure: Error) => void;

		let UnwatchSessionError: (() => void) | undefined;

		const OnSessionError = (Failure: Error): void => {
			Fail(new Error(`Relay:Connect:${Failure.message}`));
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
				Request?.close(http2.constants.NGHTTP2_CANCEL);
			} catch {}

			Reject(Failure);
		};

		Timer = ScheduleTimeout(
			Clock,

			() => {
				Fail(
					new Error(
						`Relay:Timeout:Notification/${Method}:${Timeout}ms`,
					),
				);
			},

			Timeout,
		);

		// Use the session's single shared error fan-out instead of adding an
		// `error` listener per notification frame.
		UnwatchSessionError = WatchSessionError(Client, OnSessionError);

		const Headers: Record<string, string> = {
			":method": "POST",

			":path": MountainNotificationPath,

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

		Stream.on("data", () => {});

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
						`Relay:Status:${Status}:${
							DecodegRPCMessage(Message) || "unknown"
						}`,
					),
				);

				return;
			}

			Settled = true;

			Cleanup();

			Resolve();
		});

		Stream.end(Body);
	});
};
