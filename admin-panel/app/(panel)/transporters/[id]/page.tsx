import { RoleProfile } from "@/components/admin/profile/role-profile";

export default async function TransporterDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <RoleProfile role="transporter" id={decodeURIComponent(id)} />;
}
