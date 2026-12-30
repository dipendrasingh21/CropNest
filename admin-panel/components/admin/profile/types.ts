import type { ReactNode } from "react";
import type { SummaryItem } from "@/components/admin/directory";
import type { ProfileDocument } from "@/components/admin/profile/profile-sections";
import type { Tone } from "@/components/kit/primitives";

export type ProfileTab = { slug: string; label: string; content: ReactNode };

export type ProfileModel = {
  name: string;
  roleLabel: string;
  id: string;
  meta: string[];
  badges: { label: string; tone?: Tone }[];
  summary: SummaryItem[];
  tabs: ProfileTab[];
  documents: ProfileDocument[];
};
