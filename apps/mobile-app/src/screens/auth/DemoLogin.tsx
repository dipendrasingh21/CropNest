import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button, Card } from "../../components/ui";
import { roleLabels, roleOrder } from "../../config/nav";
import { useStore } from "../../store/store";
import { AuthLayout } from "./AuthLayout";

export function DemoLogin() {
  const navigate = useNavigate();
  const { accounts } = useStore();

  if (import.meta.env.PROD) {
    return (
      <AuthLayout
        title="Demo accounts unavailable"
        subtitle="Demo authentication is disabled in production builds."
      >
        <Card className="p-5 text-[13px] leading-relaxed text-muted">
          This frontend demo does not connect to a production authentication service.
        </Card>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Explore the five role demos"
      subtitle="Choose an account to prefill sign-in. The account record—not this selection—sets your role."
      footer={
        <p className="text-center text-[12.5px] text-muted">
          All demo accounts use password <span className="font-semibold text-ink">demo1234</span>.
        </p>
      }
    >
      <div className="flex flex-col gap-2.5">
        {roleOrder.map((role) => {
          const account = accounts.find((item) => item.role === role);
          if (!account) return null;

          return (
            <Card key={account.id} className="flex items-center gap-3 p-3.5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-mint text-[13px] font-bold text-brand dark:text-mintStrong">
                {roleLabels[role].slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-bold">
                  {roleLabels[role]} · {account.name}
                </p>
                <p className="truncate text-[11.5px] text-muted">
                  {account.username} · {account.loginId}
                </p>
                <p className="truncate text-[11.5px] text-muted">
                  {account.email} · {account.phone}
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => navigate(`/login?role=${role}`)}
                aria-label={`Use ${roleLabels[role]} demo account`}
              >
                Sign in <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Card>
          );
        })}
      </div>
    </AuthLayout>
  );
}
