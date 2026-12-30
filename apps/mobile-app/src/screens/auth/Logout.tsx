import { LogOut, ShieldCheck } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Button, Card } from "../../components/ui";
import { roleLabels } from "../../config/nav";
import { useStore } from "../../store/store";
import { AuthLayout } from "./AuthLayout";

export function Logout() {
  const navigate = useNavigate();
  const { sessionAccount, role, logout, toast } = useStore();

  const signOut = () => {
    logout();
    toast("Signed out of CropNest", "info");
    navigate("/login", { replace: true });
  };

  const workspaceLabel = sessionAccount
    ? roleLabels[sessionAccount.role]
    : role
      ? roleLabels[role]
      : "CropNest";

  return (
    <AuthLayout
      title="Sign out of CropNest?"
      subtitle="Your workspace data stays saved on this device for your next sign-in."
      footer={
        <p className="text-center text-[12.5px] text-muted">
          <Link to="/" className="font-semibold text-brand dark:text-mintStrong">
            Back to CropNest home
          </Link>
        </p>
      }
    >
      <Card className="p-5 lg:p-6">
        {sessionAccount ? (
          <div className="flex items-center gap-3 rounded-2xl bg-surface2/70 p-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-mint text-brand dark:text-mintStrong">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-bold">{sessionAccount.name}</p>
              <p className="truncate text-[12px] text-muted">
                {workspaceLabel} · {sessionAccount.email}
              </p>
            </div>
          </div>
        ) : (
          <p className="rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] leading-relaxed text-muted">
            You are not signed in right now. You can sign in with a demo account or your own
            account.
          </p>
        )}

        <div className="mt-4 flex flex-col gap-2">
          {sessionAccount ? (
            <Button full size="lg" variant="danger" onClick={signOut}>
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
          ) : null}
          <Button
            full
            size="lg"
            variant="outline"
            onClick={() => {
              if (!sessionAccount) {
                navigate("/login");
                return;
              }
              navigate(`/${sessionAccount.role}`);
            }}
          >
            Stay signed in
          </Button>
        </div>
      </Card>
    </AuthLayout>
  );
}
