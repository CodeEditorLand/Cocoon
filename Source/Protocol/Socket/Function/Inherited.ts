/**
 * # Cocoon/Source/Protocol/Socket/Function/Inherited.ts: wraps an inherited socket fd.
 *
 * @module Protocol/Socket/Function/Inherited
 */

import net from "node:net";

/** Wraps an inherited socket fd as a connected `net.Socket` (no listener). */
export default (Fd: number): net.Socket => {

	return new net.Socket({ fd: Fd, readable: true, writable: true });
};
