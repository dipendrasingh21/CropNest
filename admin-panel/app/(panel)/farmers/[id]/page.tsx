import { RoleProfile } from "@/components/admin/profile/role-profile";

export default async function FarmerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RoleProfile role="farmer" id={decodeURIComponent(id)} />;
}
