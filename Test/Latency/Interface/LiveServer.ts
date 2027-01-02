/**
 * # Cocoon/Test/Latency/Interface/LiveServer.ts: live loopback HTTP/2 server handle used by the Relay latency measure.
 *
 * @module Test/Latency/Interface/LiveServer
 */

/** Live loopback HTTP/2 server exposing its port, request count and close hook. */
export default interface LiveServer {
	readonly Port: number;

	readonly Requests: number;

	Close(): Promise<void>;
}
