import { Apple, Bean, Carrot, Leaf, Wheat, type LucideIcon } from "lucide-react";

export const CATEGORY_ICON: Record<string, LucideIcon> = {
  Vegetable: Carrot,
  Fruit: Apple,
  Grain: Wheat,
  Pulse: Bean,
  Spice: Leaf,
};

export const STATUS_TONE_BY_LOT = {
  Created: "neutral",
  Verified: "success",
  Available: "success",
  Reserved: "warning",
  Stored: "info",
  Sold: "neutral",
  Completed: "success",
} as const;

export const ROLE_TINT: Record<string, string> = {
  Farmer: "bg-brand-soft text-brand-ink",
  Buyer: "bg-info-soft text-info-ink",
  "Storage Owner": "bg-warning-soft text-warning-ink",
  Transporter: "bg-secondary text-foreground",
  FPO: "bg-brand-tint text-brand-ink",
};

export function categoryIcon(category: string): LucideIcon {
  return CATEGORY_ICON[category] ?? Leaf;
}
