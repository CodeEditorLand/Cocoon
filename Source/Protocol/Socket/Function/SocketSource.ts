/**
 * # Cocoon/Source/Protocol/Socket/Function/SocketSource.ts: resolves the socket source for the transport.
 *
 * @module Protocol/Socket/Function/SocketSource
 */

import { ReadEnvironment } from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

import type SocketSelection from "../Type/SocketSelection.js";

import PipePath from "./PipePath.js";

import TransportPlan from "./TransportPlan.js";

/** Resolves the socket source for the selected transport. */
export default (
	Env: NodeJS.ProcessEnv = ReadEnvironment(),
): SocketSelection => {
	const Plan = TransportPlan(undefined, Env);

	if (
		Plan.Mode === "Unsupported" ||
		Plan.Mode === "MessagePort" ||
		Plan.Mode === "Stdio"
	) {
		throw new Error(`Cocoon:Transport:${Plan.Name}:NotSocket`);
	}

	if (Plan.Mode === "InheritedFd") {
		const Raw = (
			Env["LAND_EXTHOST_FD"] ??
			Env["VSCODE_EXTHOST_FD"] ??
			""
		).trim();

		if (Raw.length === 0) {
			throw new Error("Cocoon:Transport:InheritedSocket:MissingFd");
		}

		const Fd = Number(Raw);

		if (!Number.isInteger(Fd) || Fd < 0) {
			throw new Error(
				`Cocoon:Transport:InheritedSocket:InvalidFd:${Raw}`,
			);
		}

		return { Fd, Mode: "InheritedFd" };
	}

	const Custom = Env["LAND_EXTHOST_SOCKET"]?.trim();

	return {
		Mode: "Listen",

		Pipe: Custom && Custom.length > 0 ? Custom : PipePath(),
	};
};
