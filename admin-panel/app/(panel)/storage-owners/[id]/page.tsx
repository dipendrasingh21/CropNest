import { RoleProfile } from "@/components/admin/profile/role-profile";

export default async function StorageOwnerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <RoleProfile role="storage-owner" id={decodeURIComponent(id)} />;
}
