/**
 * # Cocoon/Test/Reverse/Function/FileSystemRequests.ts: test body proving fs.* requests call ExtHostFileSystem and convert base64 buffers.
 *
 * @module Test/Reverse/Function/FileSystemRequests
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";
import ExtHostContext from "../Value/ExtHostContext.js";

/** Assert fs.* requests call ExtHostFileSystem and convert base64 buffers. */
export default async (): Promise<void> => {
	const Calls: any[] = [];

	const Reverse = CreateReverse(
		{
			getProxy: (Identifier: any) =>
				Identifier.sid === "ExtHostFileSystem"
					? new Proxy(
							{},

							{
								get: (
									_Target: any,

									Name: string | symbol,
								) => {
									if (
										typeof Name !== "string" ||
										Name.charCodeAt(0) !== 36
									) {
										return undefined;
									}

									return async (...Args: any[]) => {
										Calls.push({ Args, Method: Name });

										if (Name === "$readFile") {
											return {
												buffer: Uint8Array.from([
													104, 105,
												]),
												byteLength: 2,
											};
										}

										return undefined;
									};
								},
							},
						)
					: undefined,
		},

		ExtHostContext,
	);

	const Resource = {
		authority: "",

		fragment: "",

		path: "/a",

		query: "",

		scheme: "mem",
	};

	await Reverse.Request(
		"fs.stat",

		JSON.stringify({ handle: 5, resource: Resource }),
	);

	await Reverse.Request(
		"fs.readdir",

		JSON.stringify({ handle: 5, resource: Resource }),
	);

	expect(
		JSON.parse(
			await Reverse.Request(
				"fs.readFile",

				JSON.stringify({ handle: 5, resource: Resource }),
			),
		),
	).toEqual({ buffer: "aGk=" });

	await Reverse.Request(
		"fs.writeFile",

		JSON.stringify({
			content: "aGk=",
			handle: 5,
			options: { create: true, overwrite: true },
			resource: Resource,
		}),
	);

	await Reverse.Request(
		"fs.mkdir",

		JSON.stringify({ handle: 5, resource: Resource }),
	);

	await Reverse.Request(
		"fs.delete",

		JSON.stringify({
			handle: 5,
			options: { recursive: true },
			resource: Resource,
		}),
	);

	await Reverse.Request(
		"fs.rename",

		JSON.stringify({
			handle: 5,
			newUri: { ...Resource, path: "/b" },
			oldUri: Resource,
			options: { overwrite: true },
		}),
	);

	await Reverse.Request(
		"fs.copy",

		JSON.stringify({
			handle: 5,
			newUri: { ...Resource, path: "/c" },
			oldUri: Resource,
			options: { overwrite: false },
		}),
	);

	expect(Calls.map((Call) => Call.Method)).toEqual([
		"$stat",

		"$readdir",

		"$readFile",

		"$writeFile",

		"$mkdir",

		"$delete",

		"$rename",

		"$copy",
	]);

	expect(Calls[0]!.Args).toEqual([5, Resource]);

	expect(Calls[1]!.Args).toEqual([5, Resource]);

	expect(Calls[2]!.Args).toEqual([5, Resource]);

	expect(Calls[3]!.Args[0]).toBe(5);

	expect(Calls[3]!.Args[1]).toEqual(Resource);

	expect(Buffer.from(Calls[3]!.Args[2].buffer).toString()).toBe("hi");

	expect(Calls[3]!.Args[3]).toEqual({
		create: true,
		overwrite: true,
	});

	expect(Calls[4]!.Args).toEqual([5, Resource]);

	expect(Calls[5]!.Args).toEqual([5, Resource, { recursive: true }]);

	expect(Calls[6]!.Args[0]).toBe(5);

	expect(Calls[6]!.Args[1]).toEqual(Resource);

	expect(Calls[6]!.Args[2]).toEqual({
		authority: "",
		fragment: "",
		path: "/b",
		query: "",
		scheme: "mem",
	});

	expect(Calls[6]!.Args[3]).toEqual({ overwrite: true });

	expect(Calls[7]!.Args[2].path).toBe("/c");

	expect(Calls[7]!.Args[3]).toEqual({ overwrite: false });
};
