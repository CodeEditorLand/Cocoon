/**
 * # Cocoon/Source/Protocol/Reverse/TaskFlow/Route/TaskFlowNotificationRoutes.ts: TaskFlowNotificationRoutes.
 *
 * @module Protocol/Reverse/TaskFlow/Route/TaskFlowNotificationRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import UnwrapValue from "../../Core/Identity/Function/UnwrapValue.js";

import TaskFlowIdOf from "../Function/TaskFlowIdOf.js";

/** Builds the vanilla task notifications (start/process/end). */

export default (): Readonly<Record<string, ReverseRoute>> => {
	const OnWillStartTask: ReverseRoute = {
		Kind: "Notification",

		Proxy: "$onWillStartTask",

		Run: async (Payload: any, State: ReverseState) => {
			const Args = Array.isArray(Payload) ? Payload : [Payload];

			const TaskId = TaskFlowIdOf(
				Args[0] && typeof Args[0] === "object" ? Args[0] : undefined,

				Args[0],
			);

			const StartId =
				Args[1] !== undefined
					? TaskFlowIdOf(
							Args[1] && typeof Args[1] === "object"
								? Args[1]
								: undefined,

							Args[1],
						)
					: TaskId;

			const ExtHostTask = ProxyOf(State, "ExtHostTask");

			await ExtHostTask.$onWillStartTask(TaskId, StartId);

			return undefined;
		},

		Shape: "ExtHostTask",
	};

	const OnDidStartTask: ReverseRoute = {
		Kind: "Notification",

		Proxy: "$onDidStartTask",

		Run: async (Payload: any, State: ReverseState) => {
			const Args = Array.isArray(Payload) ? Payload : [Payload];

			const Task = ProxyOf(State, "ExtHostTask");

			await Task.$onDidStartTask(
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

			const Task = ProxyOf(State, "ExtHostTask");

			await Task.$onDidStartTaskProcess(Value);

			return undefined;
		},

		Shape: "ExtHostTask",
	};

	const OnDidEndTaskProcess: ReverseRoute = {
		Kind: "Notification",

		Proxy: "$onDidEndTaskProcess",

		Run: async (Payload: any, State: ReverseState) => {
			const Value = UnwrapValue(Payload) ?? {};

			const Task = ProxyOf(State, "ExtHostTask");

			await Task.$onDidEndTaskProcess(Value);

			return undefined;
		},

		Shape: "ExtHostTask",
	};

	const OnDidEndTask: ReverseRoute = {
		Kind: "Notification",

		Proxy: "$OnDidEndTask",

		Run: async (Payload: any, State: ReverseState) => {
			const Args = Array.isArray(Payload) ? Payload : [Payload];

			const Task = ProxyOf(State, "ExtHostTask");

			await Task.$OnDidEndTask(Args[0], Args[1]);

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
