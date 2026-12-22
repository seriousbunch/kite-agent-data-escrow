export interface TaskAnnotation {
  taskId: string;
  datasetHash: string;
  annotator: string;
  qualityScore: number; // 0 - 100
}

export class DatasetValidator {
  public validateQuality(annotation: TaskAnnotation, minScore: number = 85): boolean {
    if (!annotation.datasetHash.startsWith("0x")) {
      throw new Error("Invalid IPFS / dataset hash format: must be 0x prefixed hex");
    }
    if (Number.isNaN(annotation.qualityScore)) {
      throw new Error("Invalid quality score: must be a number between 0 and 100");
    }
    if (annotation.qualityScore < 0 || annotation.qualityScore > 100) {
      throw new Error("Invalid quality score: must be between 0 and 100");
    }
    return annotation.qualityScore >= minScore;
  }
}
