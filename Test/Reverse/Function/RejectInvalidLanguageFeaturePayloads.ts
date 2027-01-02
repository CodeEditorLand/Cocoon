/**
 * # Cocoon/Test/Reverse/Function/RejectInvalidLanguageFeaturePayloads.ts: negative control proving language-feature routes reject non-array payloads and missing fields.
 *
 * @module Test/Reverse/Function/RejectInvalidLanguageFeaturePayloads
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import gRPCStatus from "../../../Source/Protocol/Server/Value/gRPCStatus.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert invalid language-feature payloads answer explicit InvalidArguments, MissingHandle and MissingURI errors. */
export default async (): Promise<void> => {
	const Reverse = CreateReverse(FakeRPC(), ExtHostContext);

	await expect(
		Reverse.Request("$provideHover", JSON.stringify({ handle: 1 })),
	).rejects.toMatchObject({
		Status: gRPCStatus.InvalidArgument,

		message: "Cocoon:Reverse:InvalidArguments:$provideHover",
	});

	await expect(
		Reverse.Request("$provideDocumentColors", JSON.stringify([])),
	).rejects.toMatchObject({
		Status: gRPCStatus.InvalidArgument,

		message: "Cocoon:Reverse:MissingHandle:$provideDocumentColors",
	});

	await expect(
		Reverse.Request("$provideDocumentColors", JSON.stringify([1])),
	).rejects.toMatchObject({
		Status: gRPCStatus.InvalidArgument,

		message: "Cocoon:Reverse:MissingURI:$provideDocumentColors",
	});
};
