/**
 * # Cocoon/Source/Protocol/Server/Function/Notification/RelayNotificationToMountain.ts: sends one `GenericNotification` to Mountain.
 *
 * @module Protocol/Server/Function/Notification/RelayNotificationToMountain
 */

import fs from "node:fs";

import * as http2 from "node:http2";

import { DecodeGrpcMessage } from "@codeeditorland/wind/Target/Transport/Codec.js";

import AllowsPeer from "../../../../Configuration/Route/Function/AllowsPeer.js";

import PolicyOf from "../../../../Configuration/Route/Function/PolicyOf.js";

import RouteFromEnv from "../../../../Configuration/Route/Function/RouteFromEnv.js";

import TLSEnabled from "../../../../Configuration/Route/Function/TLSEnabled.js";

import TlsEnv from "../../../../Configuration/Route/Value/TlsEnv.js";

import RelayAddress from "../../../Relay/Function/Address/RelayAddress.js";

import SplitAddress from "../../../Relay/Function/Address/SplitAddress.js";

import Frame from "../../../Relay/Function/Codec/Frame.js";

import RelayTokenHeader from "../../../Relay/Value/RelayTokenHeader.js";

import MountainNotificationPath from "../../Value/MountainNotificationPath.js";

import EncodeNotification from "./EncodeNotification.js";

/**
 * Sends one `GenericNotification` to Mountain's
 * `Vine.MountainService/SendCocoonNotification` using the Relay HTTP/2 client
 * pattern and route policy.
 */
export default (async (Method: string, Parameter: Buffer): Promise<void> => {
	const Record = RouteFromEnv();

	const Policy = PolicyOf(Record);

	if (Policy.Transport === "Disabled") {
		throw new Error(`Relay:Policy:Disabled:${Record.Route}`);
	}

	const Address = RelayAddress();

	const { Host, Port } = SplitAddress(Address);

	if (!AllowsPeer(Policy, Host)) {
		throw new Error(`Relay:Address:non_loopback:${Host}`);
	}

	const Token = process.env["VINE_AUTH_TOKEN"]?.trim();

	if (Policy.RequireToken && !Token) {
		throw new Error(`Relay:Policy:Token:missing:${Record.Route}`);
	}

	const Enabled = TLSEnabled();

	if (Policy.TLS === "Required") {
		if (!Enabled) {
			throw new Error(
				`Relay:Policy:TlsRequired:${Record.Route}:set ${TlsEnv} to enable it`,
			);
		}

		if (Policy.Transport === "Remote") {
			const CaPath = process.env["MOUNTAIN_TLS_CA"]?.trim();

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
		const CaPath = process.env["MOUNTAIN_TLS_CA"]?.trim();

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

	const Timeout = 5000;

	await new Promise<void>((Resolve, Reject) => {
		const Client = http2.connect(URL, Options);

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
				new Error(`Relay:Timeout:Notification/${Method}:${Timeout}ms`),
			);
		}, Timeout);

		Client.on("error", (Failure: Error) => {
			clearTimeout(Timer);

			Fail(new Error(`Relay:Connect:${Failure.message}`));
		});

		const Headers: Record<string, string> = {
			":method": "POST",

			":path": MountainNotificationPath,

			"content-type": "application/grpc",

			te: "trailers",
		};

		if (Token) {
			Headers[RelayTokenHeader] = Token;
		}

		const Request = Client.request(Headers);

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

		Request.on("data", () => {});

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
						`Relay:Status:${Status}:${
							DecodeGrpcMessage(Message) || "unknown"
						}`,
					),
				);

				return;
			}

			Settled = true;

			try {
				Client.close();
			} catch {}

			Resolve();
		});

		Request.end(Body);
	});
});
