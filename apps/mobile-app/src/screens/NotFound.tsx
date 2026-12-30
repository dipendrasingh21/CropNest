import { ArrowLeft, Compass, Home } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { BrandMark, WordMark } from "../components/brand";
import { Button } from "../components/ui";
import { useStore } from "../store/store";

export function NotFound() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { sessionAccount, role } = useStore();

  const dashboard = sessionAccount ? `/${sessionAccount.role}` : "/";
  const dashboardLabel = sessionAccount ? "Go to my workspace" : "Back to home";

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-bg px-5 py-12">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-brand"
        aria-hidden="true"
      >
        <div className="grain absolute inset-0 opacity-40" />
      </div>

      <div className="relative flex w-full max-w-lg flex-col items-center text-center">
        <Link
          to={sessionAccount ? dashboard : "/"}
          className="inline-flex items-center gap-2 text-brandInk"
          aria-label="CropNest home"
        >
          <BrandMark className="h-7 w-7" />
          <span className="text-brandInk">
            <WordMark className="font-display text-[18px]" />
          </span>
        </Link>

        <div className="mt-8 w-full rounded-[1.75rem] border border-line/70 bg-surface p-7 shadow-lift lg:p-9">
          <p className="font-display text-[64px] font-extrabold leading-none tracking-tight text-brand dark:text-mintStrong">
            404
          </p>
          <h1 className="mt-2 font-display text-[22px] font-extrabold tracking-tight">
            This page isn&apos;t in the mandi
          </h1>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            We couldn&apos;t find a screen at{" "}
            <code className="rounded bg-surface2 px-1.5 py-0.5 text-[12px] font-semibold text-ink">
              {pathname}
            </code>
            . The link may be outdated, or the module may live in a different workspace.
          </p>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button onClick={() => navigate(dashboard)}>
              <Home className="h-4 w-4" /> {dashboardLabel}
            </Button>
            <Button variant="outline" onClick={() => navigate(-1)}>
              <ArrowLeft className="h-4 w-4" /> Go back
            </Button>
          </div>

          {!sessionAccount ? (
            <p className="mt-4 text-[12px] text-muted">
              <Link to="/demo-login" className="font-semibold text-brand dark:text-mintStrong">
                <Compass className="mr-1 inline h-3.5 w-3.5" />
                Or explore a demo workspace
              </Link>
            </p>
          ) : role ? (
            <p className="mt-4 text-[12px] text-muted">
              You&apos;re in the {role} workspace. Use the sidebar to find any module.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
