/**
 * # Cocoon/Test/Support/Observed/Function/ObservedCalls.ts: extracts observed MainThread shapes and method pairs.
 *
 * @module Test/Support/Observed/Function/ObservedCalls
 */

import type ObservedResult from "../Interface/ObservedResult.js";

import ShapeOf from "./ShapeOf.js";

/** Extracts observed MainThread shapes and method pairs from Water events. */
export default (Events: any, Protocol: any): ObservedResult => {

	const Known = new Set<string>([
		...(Protocol.proxyOrder as string[]),

		...Object.keys(Protocol.shapeMethods as Record<string, string[]>),
	]);

	const Pairs = new Set<string>();

	const Shapes = new Set<string>();

	let ShapeEvents = 0;

	let MethodEvents = 0;

	for (const Event of (Events.events ?? []) as any[]) {
		const Port = String(Event.Port ?? "");

		if (!Port.startsWith("ExtHostRPC/MainThread")) continue;

		const Slash = Port.indexOf("/$");

		if (Slash < 0) {
			const Name = Port.slice("ExtHostRPC/".length);

			if (!Name) continue;

			ShapeEvents += 1;

			Shapes.add(ShapeOf(Name, Known) ?? Name);

			continue;
		}

		const Name = Port.slice("ExtHostRPC/".length, Slash);

		const Method = Port.slice(Slash + 1);

		const Shape = ShapeOf(Name, Known) ?? Name;

		MethodEvents += 1;

		Pairs.add(`${Shape}\u0000${Method}`);

		Shapes.add(Shape);
	}

	return {
		MethodEvents,

		Pairs: Array.from(Pairs)
			.map((Entry) => Entry.split("\u0000") as [string, string])
			.sort(([ShapeA, MethodA], [ShapeB, MethodB]) =>
				ShapeA === ShapeB
					? MethodA.localeCompare(MethodB)
					: ShapeA.localeCompare(ShapeB),
			),

		ShapeEvents,

		Shapes: Array.from(Shapes).sort(),
	};
};
