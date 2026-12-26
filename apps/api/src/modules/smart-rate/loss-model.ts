import { Prisma } from "@prisma/client";

export interface LossEstimateInput {
  cropId: string;
  cropSlug?: string;
  cropName?: string;
  storageTypeId?: string;
  durationDays: number;
}

type LossCategory = "PERISHABLE" | "GRAIN" | "GENERAL";

export interface LossEstimate {
  status: "ESTIMATED";
  category: LossCategory;
  rate: string;
  ratePer30Days: string;
  lossFraction: string;
  source: "RULE_BASED_ASSUMPTION";
  assumption: string;
  reason: null;
}

const perishableSlugs = new Set([
  "apple",
  "banana",
  "citrus",
  "grape",
  "mango",
  "onion",
  "orange",
  "papaya",
  "potato",
  "tomato",
]);
const grainSlugs = new Set([
  "barley",
  "bajra",
  "corn",
  "maize",
  "millet",
  "oats",
  "paddy",
  "rice",
  "ragi",
  "sorghum",
  "wheat",
]);

const monthlyLossRate: Record<LossCategory, Prisma.Decimal> = {
  PERISHABLE: new Prisma.Decimal("0.04"),
  GRAIN: new Prisma.Decimal("0.01"),
  GENERAL: new Prisma.Decimal("0.02"),
};

function categoryFor(input: LossEstimateInput): LossCategory {
  const slug = (input.cropSlug ?? input.cropName ?? "").trim().toLowerCase().replace(/\s+/g, "-");
  if (perishableSlugs.has(slug)) return "PERISHABLE";
  if (grainSlugs.has(slug)) return "GRAIN";
  return "GENERAL";
}

export function estimateStorageLoss(input: LossEstimateInput): LossEstimate {
  const category = categoryFor(input);
  const ratePer30Days = monthlyLossRate[category];
  const lossFraction = Prisma.Decimal.min(
    new Prisma.Decimal(1),
    ratePer30Days.mul(input.durationDays).div(30),
  );

  return {
    status: "ESTIMATED",
    category,
    rate: lossFraction.toString(),
    ratePer30Days: ratePer30Days.toString(),
    lossFraction: lossFraction.toString(),
    source: "RULE_BASED_ASSUMPTION",
    assumption: `${(ratePer30Days.mul(100)).toFixed(0)}% estimated loss per 30 days for ${category.toLowerCase()} produce, prorated linearly and capped at 100%; illustrative assumption, not a scientific guarantee.`,
    reason: null,
  };
}