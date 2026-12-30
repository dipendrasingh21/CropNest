import { ArrowRight, Check } from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Button, Card } from "../../components/ui";
import { roleLabels } from "../../config/nav";
import { useStore } from "../../store/store";
import { AuthLayout } from "./AuthLayout";

export function RoleSelect() {
  const navigate = useNavigate();
  const { sessionAccount } = useStore();

  if (!sessionAccount) return <Navigate to="/demo-login" replace />;
  if (!sessionAccount.verified) return <Navigate to="/verify-email" replace />;
  if (!sessionAccount.onboarded) return <Navigate to="/onboarding" replace />;

  const ownRole = sessionAccount.role;

  return (
    <AuthLayout
      title="Your workspace is ready"
      subtitle={`You're signed in as ${roleLabels[ownRole]} (${sessionAccount.email}). This account can only open its own workspace.`}
      footer={
        <p className="text-center text-[12.5px] text-muted">
          Need a different demo?{" "}
          <Link to="/logout" className="font-semibold text-brand dark:text-mintStrong">
            Sign out first
          </Link>
        </p>
      }
    >
      <Card className="p-5">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-mint text-brand dark:text-mintStrong">
            <Check className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-bold">{roleLabels[ownRole]} workspace</p>
            <p className="truncate text-[12px] text-muted">{sessionAccount.org}</p>
          </div>
        </div>
        <Button
          full
          size="lg"
          className="mt-4"
          onClick={() => navigate(`/${ownRole}`, { replace: true })}
        >
          Continue to {roleLabels[ownRole]} workspace <ArrowRight className="h-4 w-4" />
        </Button>
      </Card>
    </AuthLayout>
  );
}
