/**
 * # Cocoon/Source/Protocol/Server/Function/Request/HandleStream.ts: routes one HTTP/2 stream by path after auth validation.
 *
 * @module Protocol/Server/Function/Request/HandleStream
 */

import * as http2 from "node:http2";

import { GrpcStatus } from "@codeeditorland/wind/Target/Transport/Codec.js";

import CancelOperationPath from "../../Value/CancelOperationPath.js";

import OpenChannelFromMountainPath from "../../Value/OpenChannelFromMountainPath.js";

import ProcessMountainRequestPath from "../../Value/ProcessMountainRequestPath.js";

import SendMountainNotificationPath from "../../Value/SendMountainNotificationPath.js";

import Authorized from "../Stream/Authorized.js";

import SendTrailersOnly from "../Stream/SendTrailersOnly.js";

import HandleCancelOperation from "./HandleCancelOperation.js";

import HandleOpenChannel from "./HandleOpenChannel.js";

import HandleProcessRequest from "./HandleProcessRequest.js";

import HandleSendNotification from "./HandleSendNotification.js";

/** Routes one HTTP/2 stream by path after auth validation. */
export default (async (
	Stream: http2.ServerHttp2Stream,

	Headers: http2.IncomingHttpHeaders,
): Promise<void> => {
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
});
