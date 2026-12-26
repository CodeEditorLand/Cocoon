/**
 * # Cocoon/Source/Protocol/Reverse/TaskFlow/Route/TaskFlowRequestRoutes.ts: TaskFlowRequestRoutes.
 *
 * @module Protocol/Reverse/TaskFlow/Route/TaskFlowRequestRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import TaskFlowExecute from "../Execution/Function/TaskFlowExecute.js";

import TaskFlowFetch from "../Execution/Function/TaskFlowFetch.js";

import TaskFlowGetExecution from "../Execution/Function/TaskFlowGetExecution.js";

import TaskFlowTerminate from "../Execution/Function/TaskFlowTerminate.js";

/** Builds the task fetch/execute/get/terminate reverse requests. */

export default (): Readonly<Record<string, ReverseRoute>> => {

	const Fetch: ReverseRoute = {
		Kind: "Request",

		Proxy: "$provideTasks",

		Run: async (Payload: any, State: ReverseState) =>
			TaskFlowFetch(State, Payload, "fetchTasks"),

		Shape: "ExtHostTask",
	};

	const Execute: ReverseRoute = {
		Kind: "Request",

		Proxy: "$onDidStartTask",

		Run: async (Payload: any, State: ReverseState) =>
			TaskFlowExecute(State, Payload, "executeTask"),

		Shape: "ExtHostTask",
	};

	const GetExecution: ReverseRoute = {
		Kind: "Request",

		Proxy: "$provideTasks",

		Run: async (Payload: any, State: ReverseState) =>
			TaskFlowGetExecution(State, Payload, "getTaskExecution"),

		Shape: "ExtHostTask",
	};

	const Terminate: ReverseRoute = {
		Kind: "Request",

		Proxy: "$OnDidEndTask",

		Run: async (Payload: any, State: ReverseState) =>
			TaskFlowTerminate(State, Payload, "terminateTask"),

		Shape: "ExtHostTask",
	};

	return {
		ExtHostTask$executeTask: Execute,

		ExtHostTask$fetchTasks: Fetch,

		ExtHostTask$getTaskExecution: GetExecution,

		ExtHostTask$provideTasks: Fetch,

		ExtHostTask$terminateTask: Terminate,

		ExtHostTaskService$executeTask: Execute,

		ExtHostTaskService$fetchTasks: Fetch,

		ExtHostTaskService$getTaskExecution: GetExecution,

		ExtHostTaskService$terminateTask: Terminate,
	};
};
