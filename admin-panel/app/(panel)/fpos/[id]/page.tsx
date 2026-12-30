import { RoleProfile } from "@/components/admin/profile/role-profile";

export default async function FpoDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RoleProfile role="fpo" id={decodeURIComponent(id)} />;
}
