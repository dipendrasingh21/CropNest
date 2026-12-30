import { RoleProfile } from "@/components/admin/profile/role-profile";

export default async function BuyerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RoleProfile role="buyer" id={decodeURIComponent(id)} />;
}
