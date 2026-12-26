/**
 * # Cocoon/Source/Protocol/Reverse/TaskFlow/Route/TaskFlowNotificationRoutes.ts: TaskFlowNotificationRoutes.
 *
 * @module Protocol/Reverse/TaskFlow/Route/TaskFlowNotificationRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import UnwrapValue from "../../Core/Identity/Function/UnwrapValue.js";

import TaskFlowIDOf from "../Function/TaskFlowIDOf.js";

/** Builds the vanilla task notifications (start/process/end). */

export default (): Readonly<Record<string, ReverseRoute>> => {

	const OnWillStartTask: ReverseRoute = {
		Kind: "Notification",

		Proxy: "$onWillStartTask",

		Run: async (Payload: any, State: ReverseState) => {
			const Args = Array.isArray(Payload) ? Payload : [Payload];

			const TaskID = TaskFlowIDOf(
				Args[0] && typeof Args[0] === "object" ? Args[0] : undefined,

				Args[0],
			);

			const StartID =
				Args[1] !== undefined
					? TaskFlowIDOf(
							Args[1] && typeof Args[1] === "object"
								? Args[1]
								: undefined,

							Args[1],
						)

					: TaskID;

			await ProxyOf(State, "ExtHostTask").$onWillStartTask(
				TaskID,

				StartID,
			);

			return undefined;
		},

		Shape: "ExtHostTask",
	};

	const OnDidStartTask: ReverseRoute = {
		Kind: "Notification",

		Proxy: "$onDidStartTask",

		Run: async (Payload: any, State: ReverseState) => {
			const Args = Array.isArray(Payload) ? Payload : [Payload];

			await ProxyOf(State, "ExtHostTask").$onDidStartTask(
				Args[0],

				Args[1] ?? 0,

				Args[2] ?? Args[0]?.task?.definition ?? {},

				Args[3],
			);

			return undefined;
		},

		Shape: "ExtHostTask",
	};

	const OnDidStartTaskProcess: ReverseRoute = {
		Kind: "Notification",

		Proxy: "$onDidStartTaskProcess",

		Run: async (Payload: any, State: ReverseState) => {
			const Value = UnwrapValue(Payload) ?? {};

			await ProxyOf(State, "ExtHostTask").$onDidStartTaskProcess(Value);

			return undefined;
		},

		Shape: "ExtHostTask",
	};

	const OnDidEndTaskProcess: ReverseRoute = {
		Kind: "Notification",

		Proxy: "$onDidEndTaskProcess",

		Run: async (Payload: any, State: ReverseState) => {
			const Value = UnwrapValue(Payload) ?? {};

			await ProxyOf(State, "ExtHostTask").$onDidEndTaskProcess(Value);

			return undefined;
		},

		Shape: "ExtHostTask",
	};

	const OnDidEndTask: ReverseRoute = {
		Kind: "Notification",

		Proxy: "$OnDidEndTask",

		Run: async (Payload: any, State: ReverseState) => {
			const Args = Array.isArray(Payload) ? Payload : [Payload];

			await ProxyOf(State, "ExtHostTask").$OnDidEndTask(Args[0], Args[1]);

			return undefined;
		},

		Shape: "ExtHostTask",
	};

	return {
		ExtHostTask$OnDidEndTask: OnDidEndTask,

		ExtHostTask$onDidEndTask: OnDidEndTask,

		ExtHostTask$onDidEndTaskProcess: OnDidEndTaskProcess,

		ExtHostTask$onDidStartTask: OnDidStartTask,

		ExtHostTask$onDidStartTaskProcess: OnDidStartTaskProcess,

		ExtHostTask$onWillStartTask: OnWillStartTask,

		ExtHostTaskService$OnDidEndTask: OnDidEndTask,

		ExtHostTaskService$onWillStartTask: OnWillStartTask,
	};
};
