import { createHash } from "crypto";

export interface DatasetChunk {
  chunkIndex: number;
  dataHash: string; // sha256 of payload chunk
  byteSize: number;
  provider: string;
}

export interface MerkleVerificationResult {
  root: string;
  leafCount: number;
  isValid: boolean;
  computedRoot: string;
}

const EMPTY_MERKLE_ROOT =
  "0x0000000000000000000000000000000000000000000000000000000000000000";

function normalizeHash(value: string): string {
  return value.toLowerCase();
}

export class DatasetMerkleAnchor {
  private leaves: string[] = [];

  constructor(chunks?: DatasetChunk[]) {
    if (chunks) {
      this.leaves = chunks.map(c => this.hashChunk(c));
    }
  }

  private sha256Hex(input: string): string {
    return createHash("sha256").update(input).digest("hex");
  }

  private hashLeafPair(left: string, right: string): string {
    return this.sha256Hex(left + right);
  }

  private validateChunk(chunk: DatasetChunk): void {
    if (!Number.isInteger(chunk.chunkIndex) || chunk.chunkIndex < 0) {
      throw new Error(
        `Invalid chunkIndex: expected a non-negative integer, received ${chunk.chunkIndex}`
      );
    }

    if (!Number.isInteger(chunk.byteSize) || chunk.byteSize <= 0) {
      throw new Error(
        `Invalid byteSize: expected a positive integer, received ${chunk.byteSize}`
      );
    }

    if (typeof chunk.dataHash !== "string" || chunk.dataHash.trim().length === 0) {
      throw new Error("Invalid dataHash: expected a non-empty string");
    }

    if (typeof chunk.provider !== "string" || chunk.provider.trim().length === 0) {
      throw new Error("Invalid provider: expected a non-empty string");
    }
  }

  public hashChunk(chunk: DatasetChunk): string {
    this.validateChunk(chunk);
    const raw = `${chunk.chunkIndex}:${normalizeHash(chunk.dataHash)}:${chunk.byteSize}:${normalizeHash(chunk.provider)}`;
    return this.sha256Hex(raw);
  }

  public addChunk(chunk: DatasetChunk): number {
    const leaf = this.hashChunk(chunk);
    this.leaves.push(leaf);
    return this.leaves.length - 1;
  }

  public computeMerkleRoot(): string {
    if (this.leaves.length === 0) {
      return EMPTY_MERKLE_ROOT;
    }

    let layer = [...this.leaves];

    while (layer.length > 1) {
      const nextLayer: string[] = [];
      for (let i = 0; i < layer.length; i += 2) {
        // Odd leaf duplication: pair the last leaf with itself
        const right = i + 1 < layer.length ? layer[i + 1] : layer[i];
        nextLayer.push(this.hashLeafPair(layer[i], right));
      }
      layer = nextLayer;
    }

    return "0x" + layer[0];
  }

  public getLeafCount(): number {
    return this.leaves.length;
  }

  public verifyIntegrity(expectedRoot: string): MerkleVerificationResult {
    const computedRoot = this.computeMerkleRoot();
    return {
      root: expectedRoot,
      leafCount: this.leaves.length,
      isValid: normalizeHash(computedRoot) === normalizeHash(expectedRoot),
      computedRoot
    };
  }
}
