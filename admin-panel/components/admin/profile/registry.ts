import type { Lookups } from "@/components/admin/lookups";
import { buildBuyerProfile } from "@/components/admin/profile/buyer-profile";
import { buildFarmerProfile } from "@/components/admin/profile/farmer-profile";
import { buildFpoProfile } from "@/components/admin/profile/fpo-profile";
import type { RoleKey } from "@/components/admin/profile/role-profile";
import { buildStorageOwnerProfile } from "@/components/admin/profile/storage-owner-profile";
import { buildTransporterProfile } from "@/components/admin/profile/transporter-profile";
import type { ProfileModel } from "@/components/admin/profile/types";
import type { AdminData, Buyer, Farmer, Fpo, StorageOwner, Transporter } from "@/lib/data";

type ProfileRecord = Farmer | Buyer | StorageOwner | Transporter | Fpo;

export function builderForProfile(
  role: RoleKey,
  data: AdminData,
  record: ProfileRecord,
  lookups: Lookups,
): ProfileModel {
  if (role === "farmer") return buildFarmerProfile(data, record as Farmer, lookups);
  if (role === "buyer") return buildBuyerProfile(data, record as Buyer, lookups);
  if (role === "storage-owner")
    return buildStorageOwnerProfile(data, record as StorageOwner, lookups);
  if (role === "transporter") return buildTransporterProfile(data, record as Transporter, lookups);
  return buildFpoProfile(data, record as Fpo, lookups);
}
