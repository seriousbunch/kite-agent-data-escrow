import { DatasetValidator, TaskAnnotation } from "./dataset-validator";

export class KiteAgentDataEscrowClient {
  public readonly validator: DatasetValidator;
  public readonly chainId: bigint;

  constructor(chainId: bigint = 2368n) {
    this.validator = new DatasetValidator();
    this.chainId = chainId;
  }

  public canReleaseEscrow(annotation: TaskAnnotation, threshold: number): boolean {
    // Guard against out-of-range thresholds; quality scores are bounded to 0-100.
    if (!Number.isFinite(threshold) || threshold < 0 || threshold > 100) {
      return false;
    }

    return this.validator.validateQuality(annotation, threshold);
  }
}
