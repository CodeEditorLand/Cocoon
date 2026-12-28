// Minimal VSBuffer fixture for Cocoon full-handshake smoke tests.
export class VSBuffer {

	constructor(buffer) {
		this.buffer = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
	}

	get byteLength() {
		return this.buffer.length;
	}

	readUInt8(offset) {
		return this.buffer.readUInt8(offset);
	}

	writeUInt8(value, offset) {
		this.buffer.writeUInt8(value, offset);
	}

	toString() {
		return this.buffer.toString("utf8");
	}

	static alloc(size) {
		return new VSBuffer(Buffer.alloc(size));
	}

	static wrap(value) {
		return new VSBuffer(Buffer.from(value));
	}

	static fromString(value) {
		return new VSBuffer(Buffer.from(value, "utf8"));
	}
}
