/**
 * # Cocoon/Source/Protocol/Reverse/Terminal/Arguments/Function/TerminalOpenedOf.ts: TerminalOpenedOf.
 *
 * @module Protocol/Reverse/Terminal/Arguments/Function/TerminalOpenedOf
 */

import TerminalIdOf from "./TerminalIdOf.js";

import TerminalRecordOf from "./TerminalRecordOf.js";

/** Extracts the `$acceptTerminalOpened` arguments from object or positional payloads. */

export default (
	Payload: any,

	Method: string,): {
	Id: string | number;

	ExtHostTerminalId: string | undefined;

	Name: string;

	LaunchConfig: any;

	Pid: any;
} => {
	const Positional =
		Array.isArray(Payload) &&
		Payload.length >= 3 &&
		typeof Payload[2] === "string";

	if (Positional) {
		const Id = TerminalIdOf([Payload[0]], Method);

		const Name = Payload[2] as string;

		const Raw = Payload[3];

		const LaunchConfig =
			Raw && typeof Raw === "object" && !Array.isArray(Raw)
				? {
						...Raw,

						name: typeof Raw.name === "string" ? Raw.name : Name,
					}
				: { name: Name };

		const ExtHostTerminalIdRaw = Payload[1];

		return {
			ExtHostTerminalId:
				typeof ExtHostTerminalIdRaw === "string" &&
				ExtHostTerminalIdRaw.length > 0
					? ExtHostTerminalIdRaw
					: undefined,

			Id,

			LaunchConfig,

			Name,

			Pid: undefined,
		};
	}

	const Record = TerminalRecordOf(Payload);

	const Id = TerminalIdOf(Payload, Method);

	const Name =
		typeof Record?.name === "string"
			? Record.name
			: typeof Record?.title === "string"
				? Record.title
				: "";

	const ExtHostTerminalIdRaw =
		typeof Record === "object" && Record !== null
			? (Record.extHostTerminalId ?? Record.extHostId)
			: undefined;

	const LaunchConfig: any = { name: Name };

	if (Record && typeof Record === "object") {
		for (const Field of [
			"executable",

			"args",

			"cwd",

			"env",

			"hideFromUser",

			"titleTemplate",
		]) {
			if (Record[Field] !== undefined) {
				LaunchConfig[Field] = Record[Field];
			}
		}
	}

	return {
		ExtHostTerminalId:
			typeof ExtHostTerminalIdRaw === "string" &&
			ExtHostTerminalIdRaw.length > 0
				? ExtHostTerminalIdRaw
				: undefined,

		Id,

		LaunchConfig,

		Name,

		Pid: Record?.pid ?? Record?.processId,
	};
};
