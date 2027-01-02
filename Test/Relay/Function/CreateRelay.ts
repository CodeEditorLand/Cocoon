/**
 * # Cocoon/Test/Relay/Function/CreateRelay.ts: test body proving `CreateRelay` posts a gRPC generic request and resolves the JSON result.
 *
 * @module Test/Relay/Function/CreateRelay
 */

import { expect, vi } from "vitest";

import DecodeRequest from "../../../Source/Protocol/Relay/Function/Codec/DecodeRequest.js";

import EncodeResponse from "../../../Source/Protocol/Relay/Function/Codec/EncodeResponse.js";

import Frame from "../../../Source/Protocol/Relay/Function/Codec/Frame.js";

import Unframe from "../../../Source/Protocol/Relay/Function/Codec/Unframe.js";

import MountainRoute from "../Value/MountainRoute.js";

import SetEnvironment from "./SetEnvironment.js";

/** Drive the Relay hook over a mocked HTTP/2 session and assert the framed request and headers. */
export default async (): Promise<void> => {
	const Captured: any = { Requests: [] };

	const FakeSession = (URL: string) => {
		const Listeners: Record<string, (Value: any) => void> = {};

		return {
			close: () => {},

			destroy: () => {},

			on: (Event: string, Listener: (Value: any) => void) => {
				Listeners[Event] = Listener;
			},

			request: (Headers: Record<string, string>) => {
				const Stream: any = {
					Listeners: {} as Record<string, (Value: any) => void>,

					end: (Body: Buffer) => {
						Captured.Requests.push({ Body, Headers, URL });

						const Message = Fake_Message(Headers, Body);

						queueMicrotask(() => {
							Stream.Listeners["response"]?.({
								"content-type": "application/grpc",
							});

							Stream.Listeners["data"]?.(Message);

							Stream.Listeners["trailers"]?.({
								"grpc-status": "0",
							});

							Stream.Listeners["end"]?.();
						});
					},

					on: (Event: string, Listener: (Value: any) => void) => {
						Stream.Listeners[Event] = Listener;
					},
				};

				return Stream;
			},
		};
	};

	const Fake_Message = (
		Headers: Record<string, string>,

		Body: Buffer,
	) => {
		const Framed = Frame(
			EncodeResponse(
				1,

				Buffer.from(
					JSON.stringify({ echo: Headers[":path"] }),

					"utf8",
				),
			),
		);

		expect(Body.length).toBeGreaterThan(5);

		return Framed;
	};

	vi.doMock("node:http2", () => ({
		connect: (URL: string) => {
			Captured.URL = URL;

			return FakeSession(URL);
		},
	}));

	vi.resetModules();

	SetEnvironment("LAND_MOUNTAIN_GRPC", undefined);

	SetEnvironment("MOUNTAIN_GRPC_PORT", undefined);

	SetEnvironment("VINE_AUTH_TOKEN", "session-secret");

	const { default: CreateRelay } = await import(
		"../../../Source/Protocol/Relay/Function/Transport/CreateRelay.js"
	);

	expect(
		await CreateRelay({ Timeout: 1000 })(
			"ExtHostRPC/MainThreadCommandsShape",

			"$executeCommand",

			["workbench.action.files.save"],

			MountainRoute,
		),
	).toEqual({
		echo: "/Vine.CocoonService/ProcessMountainRequest",
	});

	expect(Captured.URL).toBe("http://127.0.0.1:50051");

	expect(Captured.Requests).toHaveLength(1);

	const Sent = Captured.Requests[0];

	expect(Sent.Headers[":method"]).toBe("POST");

	expect(Sent.Headers[":path"]).toBe(
		"/Vine.CocoonService/ProcessMountainRequest",
	);

	expect(Sent.Headers["content-type"]).toBe("application/grpc");

	expect(Sent.Headers["te"]).toBe("trailers");

	expect(Sent.Headers["x-vine-auth-token"]).toBe("session-secret");

	const Message = Unframe(Sent.Body);

	expect(Message).toBeDefined();

	const Decoded = DecodeRequest(Message!);

	expect(Decoded.RequestIdentifier).toBe(1);

	expect(Decoded.Method).toBe("executeCommand");

	expect(JSON.parse(Decoded.Parameter.toString("utf8"))).toEqual([
		"workbench.action.files.save",
	]);
};
