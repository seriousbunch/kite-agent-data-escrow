export interface ContributorShare {
  annotator: string;
  labelsVerified: number;
  qualityBonusBps: number; // e.g. 500 = +5% bonus for high accuracy
}

export interface RevenueDisbursementResult {
  totalPoolWei: bigint;
  totalDistributedWei: bigint;
  platformFeeWei: bigint;
  allocations: Array<{ annotator: string; payoutWei: bigint }>;
}

/**
 * RevenueShareCalculator
 * Computes fair multi-annotator micropayment splits weighted by verified label counts and accuracy bonuses
 */
export class RevenueShareCalculator {
  private platformFeeBps: number;

  constructor(platformFeeBps: number = 300) { // 3.0% protocol treasury fee
    if (!Number.isInteger(platformFeeBps) || platformFeeBps < 0 || platformFeeBps > 10000) {
      throw new Error("Platform fee bps must be an integer between 0 and 10000");
    }
    this.platformFeeBps = platformFeeBps;
  }

  public calculatePayouts(
    totalPoolWei: bigint,
    contributors: ContributorShare[]
  ): RevenueDisbursementResult {
    if (totalPoolWei <= 0n) {
      throw new Error("Total pool amount must be positive");
    }
    if (contributors.length === 0) {
      throw new Error("Contributors list cannot be empty");
    }

    for (const c of contributors) {
      if (!Number.isInteger(c.labelsVerified) || c.labelsVerified < 0) {
        throw new Error("Contributor labelsVerified must be a non-negative integer");
      }
      if (!Number.isInteger(c.qualityBonusBps) || c.qualityBonusBps < 0) {
        throw new Error("Contributor qualityBonusBps must be a non-negative integer");
      }
      if (10000 + c.qualityBonusBps <= 0) {
        throw new Error("Contributor effective weight multiplier must be positive");
      }
    }

    const platformFeeWei = (totalPoolWei * BigInt(this.platformFeeBps)) / 10000n;
    const distributableWei = totalPoolWei - platformFeeWei;

    // Calculate effective weight per contributor: labelsVerified * (10000 + qualityBonusBps)
    const weights: bigint[] = contributors.map(
      (c) => BigInt(c.labelsVerified) * BigInt(10000 + c.qualityBonusBps)
    );

    const totalWeight = weights.reduce((acc, w) => acc + w, 0n);
    if (totalWeight <= 0n) {
      throw new Error("Total contributor weight must be greater than zero");
    }

    let distributedSum = 0n;
    const allocations = contributors.map((c, idx) => {
      const payout = (distributableWei * weights[idx]) / totalWeight;
      distributedSum += payout;
      return {
        annotator: c.annotator,
        payoutWei: payout,
      };
    });

    return {
      totalPoolWei,
      totalDistributedWei: distributedSum,
      platformFeeWei,
      allocations,
    };
  }
}
