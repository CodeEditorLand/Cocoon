/**
 * # Cocoon/Test/Support/Observed.ts: observed MainThread call extraction.
 *
 * @module Test/Support/Observed
 *
 * ## Contract
 *
 * - `ObservedCalls(Events, Protocol) -> ObservedResult`: reads Water
 *   `Harness/Events.json` `events[]` and keeps every `Port` starting with
 *   `ExtHostRPC/MainThread`:
 *   - surface-level port `ExtHostRPC/<Shape>` -> `ShapeEvents += 1`, shape added
 *     to `Shapes`;
 *   - method-level port `ExtHostRPC/<Name>/$method` -> `MethodEvents += 1`,
 *     `[Shape, Method]` added to `Pairs`, shape added to `Shapes`.
 * - Shape names resolve through the proxy identifier aliases from VS Code
 *   `extHost.protocol.ts` (`MainThreadChatSkills` ->
 *   `MainThreadLanguageModelToolsShape`), then `<Name>` as-is, `<Name>Shape`, or
 *   `<Base>Shape<N>` for digit-suffixed names (`MainThreadChatAgents2` ->
 *   `MainThreadChatAgentsShape2`); an unresolved name is returned unchanged so
 *   the gate fails instead of dropping it.
 * - `Shapes` is sorted unique; `Pairs` is sorted unique.
 *
 * ## Limits
 *
 * - Reads only `events[].Port`; `Stack` duplicates are ignored.
 * - Does not normalize numeric-id `ExtHostRPC/<numeric id>/$method` ports (those
 *   are `ExtHost`-side frames, not `MainThread` calls).
 */

export interface ObservedResult {

	Pairs: Array<[string, string]>;

	ShapeEvents: number;

	MethodEvents: number;

	Shapes: string[];
}

/**
 * Proxy identifier aliases from VS Code `extHost.protocol.ts`: the identifier
 * name differs from the shape name (`MainThreadLanguageModelTools:
 * createProxyIdentifier("MainThreadChatSkills")`).
 */
const Aliases: Readonly<Record<string, string>> = {

	MainThreadChatSkills: "MainThreadLanguageModelToolsShape",
};

function ShapeOf(
	Name: string,

	Known: Set<string>,
): string | null {

	const Alias = Aliases[Name];

	if (Alias !== undefined && Known.has(Alias)) return Alias;

	if (Known.has(Name)) return Name;

	if (Known.has(`${Name}Shape`)) return `${Name}Shape`;

	const Match = /^(.*?)(\d+)$/.exec(Name);

	if (Match && Known.has(`${Match[1]}Shape${Match[2]}`)) {
		return `${Match[1]}Shape${Match[2]}`;
	}

	return null;
}

/** Extracts observed MainThread shapes and method pairs from Water events. */
export function ObservedCalls(Events: any, Protocol: any): ObservedResult {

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

	const SortedPairs = Array.from(Pairs)
		.map((Entry) => Entry.split("\u0000") as [string, string])
		.sort(([ShapeA, MethodA], [ShapeB, MethodB]) =>
			ShapeA === ShapeB
				? MethodA.localeCompare(MethodB)
				: ShapeA.localeCompare(ShapeB),
		);

	return {
		MethodEvents,

		Pairs: SortedPairs,

		ShapeEvents,

		Shapes: Array.from(Shapes).sort(),
	};
}
