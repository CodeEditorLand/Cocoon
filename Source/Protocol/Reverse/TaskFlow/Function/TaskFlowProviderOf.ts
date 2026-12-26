/**
 * # Cocoon/Source/Protocol/Reverse/TaskFlow/Function/TaskFlowProviderOf.ts: TaskFlowProviderOf.
 *
 * @module Protocol/Reverse/TaskFlow/Function/TaskFlowProviderOf
 */

import type TaskFlowProviderRef from "../../Contract/Interface/TaskFlowProviderRef.js";

/** Normalizes one provider reference (`{handle,type}`, `[handle,type]`). */

export default (Raw: any): TaskFlowProviderRef | undefined => {

	if (Array.isArray(Raw)) {
		const Handle = Number(Raw[0]);

		return Number.isFinite(Handle)

			? { Handle, Type: String(Raw[1] ?? "") }

			: undefined;
	}

	if (Raw && typeof Raw === "object") {
		const HandleRaw = Raw.handle ?? Raw.Handle ?? Raw.providerHandle;

		const Handle = Number(
			HandleRaw && typeof HandleRaw === "object"
				? (HandleRaw.value ?? HandleRaw.Value)
				: HandleRaw,
		);

		if (Number.isFinite(Handle)) {
			return {
				Handle,

				Type: String(Raw.type ?? Raw.Type ?? ""),
			};
		}
	}

	return undefined;
};
