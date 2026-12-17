/**
 * @module IGRPCServerService
 * @description
 * Interface for Cocoon's gRPC server service.
 * Responsible for handling Mountain gRPC requests and notifications.
 *
 * Based on Mountain's Vine protocol specification.
 */

export interface IGRPCServerService {

	readonly _serviceBrand: undefined;

	/**
	 * Start the gRPC server
	 */
	start(): Promise<void>;

	/**
	 * Stop the gRPC server
	 */
	stop(): Promise<void>;

	/**
	 * Get server status
	 */
	getStatus(): {
		running: boolean;

		port: number;

		uptime?: number;

		errorCount: number;
	};
}

// The `Context.GenericTag` value was removed: its only consumers were the two
// `Layer.effect` exports in `Services/gRPC/Server/Service.ts`, which were
// themselves dead. The interface above is still implemented by
// `GRPCServerService`; the live singleton is reached through
// `EffectServices.getRPCServer()` in `Service/Mapping.ts`.
