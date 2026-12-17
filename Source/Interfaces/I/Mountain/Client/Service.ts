/**
 * @module IMountainClientService
 * @description
 * Interface for Cocoon's Mountain gRPC client service.
 * Responsible for communicating with Mountain via gRPC.
 *
 * Based on Mountain's Vine protocol specification.
 */

export interface IMountainClientService {

	readonly _serviceBrand: undefined;

	/**
	 * Connect to Mountain gRPC server
	 */
	connect(): Promise<void>;

	/**
	 * Disconnect from Mountain
	 */
	disconnect(): Promise<void>;

	/**
	 * Reconnect to Mountain
	 */
	reconnect(): Promise<void>;

	/**
	 * Send request to Mountain
	 */
	sendRequest(method: string, parameters: any): Promise<any>;

	/**
	 * Send notification to Mountain
	 */
	sendNotification(method: string, parameters: any): Promise<void>;

	/**
	 * Cancel operation
	 */
	cancelOperation(requestIdentifier: number, reason: string): Promise<void>;

	/**
	 * Get connection status
	 */
	getStatus(): {
		connected: boolean;

		mountainHost: string;

		mountainPort: number;

		errorCount: number;

		uptime?: number;
	};
}

// The `Effect.Service(...)` wrapper was commented out and its argument list left
// behind, so this was a comma expression: `"Service/MountainClient"` was
// evaluated and discarded, and the object below is what the export actually
// held. Written plainly, with the same shape and no dead operand.
export const IMountainClientService = {

	effect: async function () {
		// Implementation will be provided in MountainClientService.ts
		return {} as IMountainClientService;
	},
};
