const DEFAULT_EPOCH = 1704067200000n; // 2024-01-01T00:00:00.000Z
const WORKER_ID_BITS = 5n;
const DATACENTER_ID_BITS = 5n;
const SEQUENCE_BITS = 12n;

const MAX_WORKER_ID = (1n << WORKER_ID_BITS) - 1n;
const MAX_DATACENTER_ID = (1n << DATACENTER_ID_BITS) - 1n;
const SEQUENCE_MASK = (1n << SEQUENCE_BITS) - 1n;

const WORKER_SHIFT = SEQUENCE_BITS;
const DATACENTER_SHIFT = SEQUENCE_BITS + WORKER_ID_BITS;
const TIMESTAMP_SHIFT = SEQUENCE_BITS + WORKER_ID_BITS + DATACENTER_ID_BITS;

const waitNextMillis = (lastTimestamp: bigint): bigint => {
  let timestamp = BigInt(Date.now());
  while (timestamp <= lastTimestamp) {
    timestamp = BigInt(Date.now());
  }
  return timestamp;
};

export class SnowflakeIdWorker {
  private sequence = 0n;
  private lastTimestamp = -1n;

  constructor(
    private readonly workerId: bigint,
    private readonly datacenterId: bigint,
    private readonly epoch: bigint = DEFAULT_EPOCH,
  ) {
    if (workerId < 0n || workerId > MAX_WORKER_ID) {
      throw new Error(`workerId must be between 0 and ${MAX_WORKER_ID.toString()}`);
    }
    if (datacenterId < 0n || datacenterId > MAX_DATACENTER_ID) {
      throw new Error(`datacenterId must be between 0 and ${MAX_DATACENTER_ID.toString()}`);
    }
  }

  nextId(): string {
    let timestamp = BigInt(Date.now());

    if (timestamp < this.lastTimestamp) {
      throw new Error('Clock moved backwards. Refusing to generate id.');
    }

    if (timestamp === this.lastTimestamp) {
      this.sequence = (this.sequence + 1n) & SEQUENCE_MASK;
      if (this.sequence === 0n) {
        timestamp = waitNextMillis(this.lastTimestamp);
      }
    } else {
      this.sequence = 0n;
    }

    this.lastTimestamp = timestamp;

    const id =
      ((timestamp - this.epoch) << TIMESTAMP_SHIFT) |
      (this.datacenterId << DATACENTER_SHIFT) |
      (this.workerId << WORKER_SHIFT) |
      this.sequence;

    return id.toString();
  }
}

const workerId = BigInt(Number(process.env.SNOWFLAKE_WORKER_ID || 1));
const datacenterId = BigInt(Number(process.env.SNOWFLAKE_DATACENTER_ID || 1));

const defaultWorker = new SnowflakeIdWorker(workerId, datacenterId);

export const idUtil = {
  snowflake(): string {
    return defaultWorker.nextId();
  },
};
