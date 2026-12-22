// Minimal PersistentProtocol/BufferedEmitter fixture (4-byte length frames).
export class BufferedEmitter {

	constructor() {
		this.listeners = new Set();
	}

	get event() {
		return (listener) => {
			this.listeners.add(listener);

			return { dispose: () => this.listeners.delete(listener) };
		};
	}

	fire(value) {
		for (const listener of [...this.listeners]) listener(value);
	}
}

export class PersistentProtocol {

	constructor({ socket }) {
		this.socket = socket;

		this.listeners = new Set();

		this.pending = Buffer.alloc(0);

		this.socket.onData((chunk) => {
			this.pending = Buffer.concat([this.pending, Buffer.from(chunk)]);

			while (this.pending.length >= 4) {
				const length = this.pending.readUInt32BE(0);

				if (this.pending.length < 4 + length) break;

				const payload = this.pending.subarray(4, 4 + length);

				this.pending = this.pending.subarray(4 + length);

				for (const listener of [...this.listeners])

					listener({ buffer: payload });
			}
		});
	}

	onMessage(listener) {
		this.listeners.add(listener);

		return { dispose: () => this.listeners.delete(listener) };
	}

	send(message) {
		const bytes = Buffer.from(message.buffer);

		const header = Buffer.alloc(4);

		header.writeUInt32BE(bytes.length, 0);

		this.socket.write(Buffer.concat([header, bytes]));
	}

	sendResume() {}

	drain() {}
}
