/**
 * # Cocoon/Test/DropFileData/Function/CreateRelay.ts: test body reviving a `$tree:resolveDropFileData` Relay reply into the fixture VSBuffer.
 *
 * @module Test/DropFileData/Function/CreateRelay
 */

import path from "node:path";

import { pathToFileURL } from "node:url";

import { expect, vi } from "vitest";

import EncodeResponse from "../../../Source/Protocol/Relay/Function/Codec/EncodeResponse.js";

import Frame from "../../../Source/Protocol/Relay/Function/Codec/Frame.js";

import MountainRoute from "../Value/MountainRoute.js";

import RestFixtureRoot from "../Value/RestFixtureRoot.js";

import SetEnvironment from "./SetEnvironment.js";

/** Drive the Relay hook over a mocked HTTP/2 session and assert the revived VSBuffer bytes. */
export default async (): Promise<void> => {
	const Payload = Buffer.from("drop-bytes", "utf8");

	const FakeSession = () => ({
		close: () => {},

		destroy: () => {},

		on: () => {},

		request: () => {
			const Stream: any = {
				Listeners: {} as Record<string, (Value: any) => void>,

				end: () => {
					queueMicrotask(() => {
						Stream.Listeners["response"]?.({
							"content-type": "application/grpc",
						});

						Stream.Listeners["data"]?.(
							Frame(
								EncodeResponse(
									1,

									Buffer.from(
										JSON.stringify({
											buffer: Payload.toString("base64"),
										}),

										"utf8",
									),
								),
							),
						);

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
	});

	vi.doMock("node:http2", () => ({
		connect: () => FakeSession(),
	}));

	vi.resetModules();

	SetEnvironment("LAND_MOUNTAIN_GRPC", "127.0.0.1:50051");

	SetEnvironment("VINE_AUTH_TOKEN", "session-secret");

	SetEnvironment("LandRoute", undefined);

	SetEnvironment("MOUNTAIN_ENABLE_TLS", undefined);

	(globalThis as any)._VSCODE_FILE_ROOT = RestFixtureRoot;

	const { default: CreateRelay } = await import(
		"../../../Source/Protocol/Relay/Function/Transport/CreateRelay.js"
	);

	const Result = await CreateRelay({ Timeout: 1000 })(
		"ExtHostRPC/MainThreadTreeViewsShape",

		"$resolveDropFileData",

		["land.view", 1, "file-1"],

		MountainRoute,
	);

	const { VSBuffer } = await import(
		pathToFileURL(path.join(RestFixtureRoot, "vs/base/common/buffer.js"))
			.href
	);

	expect(Result).toBeInstanceOf(VSBuffer);

	expect(Buffer.from(Result.buffer).toString("utf8")).toBe("drop-bytes");
};
