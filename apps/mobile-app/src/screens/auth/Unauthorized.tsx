import { ArrowRight, Lock, ShieldAlert } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Button, Card } from "../../components/ui";
import { roleLabels } from "../../config/nav";
import { useStore } from "../../store/store";
import { AuthLayout } from "./AuthLayout";

export function Unauthorized() {
  const navigate = useNavigate();
  const { sessionAccount } = useStore();

  const homeTarget = sessionAccount ? `/${sessionAccount.role}` : "/login";

  const ownRoleLabel = sessionAccount ? roleLabels[sessionAccount.role] : null;

  return (
    <AuthLayout
      title="You can't open this workspace"
      subtitle="Role-based access keeps every workspace private. This account isn't allowed to view that role's screens."
      footer={
        <p className="text-center text-[12.5px] text-muted">
          <Link to="/" className="font-semibold text-brand dark:text-mintStrong">
            Back to CropNest home
          </Link>
        </p>
      }
    >
      <Card className="p-5 lg:p-6">
        <div className="flex items-start gap-3 rounded-2xl border border-danger/25 bg-danger/5 p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-danger/10 text-danger">
            <ShieldAlert className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[13.5px] font-bold">403 · Unauthorized access</p>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">
              {sessionAccount ? (
                <>
                  You&apos;re signed in as{" "}
                  <span className="font-semibold text-ink">
                    {ownRoleLabel
                      ? `${ownRoleLabel} (${sessionAccount.email})`
                      : sessionAccount.email}
                  </span>
                  . A {ownRoleLabel?.toLowerCase()} session can only open the{" "}
                  {ownRoleLabel?.toLowerCase()} workspace.
                </>
              ) : (
                "Sign in with the right account to open this workspace."
              )}
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <Button full size="lg" onClick={() => navigate(homeTarget, { replace: true })}>
            {ownRoleLabel ? `Go to my ${ownRoleLabel.toLowerCase()} workspace` : "Sign in"}{" "}
            <ArrowRight className="h-4 w-4" />
          </Button>
          <Button full variant="outline" onClick={() => navigate("/logout")}>
            <Lock className="h-4 w-4" /> Switch account
          </Button>
        </div>
      </Card>
    </AuthLayout>
  );
}
