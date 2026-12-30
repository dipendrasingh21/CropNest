import { ArrowUpRight, Gavel, Layers, Users } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { GradeDonut, TrendArea } from "../../components/charts";
import { Card, DemoTag, Progress, SectionHeader, StatTile } from "../../components/ui";
import { fpoAggregationTrend, gradeDistribution } from "../../data/mock";
import { formatQty } from "../../lib/format";
import { useStore } from "../../store/store";

export function FpoHome() {
  const navigate = useNavigate();
  const { members, fpoLots, bids } = useStore();

  const activeMembers = members.filter((member) => member.active).length;
  const aggregated = members.reduce((sum, member) => sum + member.contributionQuintal, 0);
  const seasonQty = fpoAggregationTrend[fpoAggregationTrend.length - 1]?.value ?? 0;
  const fpoBids = bids.filter((bid) => bid.lotId.startsWith("CL-"));
  const openBids = fpoBids.filter((bid) => bid.status === "pending" || bid.status === "countered");
  const topContributors = [...members]
    .sort((a, b) => b.contributionQuintal - a.contributionQuintal)
    .slice(0, 4);
  const maxContribution = topContributors[0]?.contributionQuintal ?? 1;

  const quickActions = [
    { label: "Members", icon: Users, onClick: () => navigate("/fpo/members") },
    { label: "Lots", icon: Layers, onClick: () => navigate("/fpo/lots") },
    { label: "Bids", icon: Gavel, onClick: () => navigate("/fpo/bids") },
  ];

  return (
    <div className="flex flex-col gap-5">
      <section className="relative overflow-hidden rounded-card bg-brand p-5 text-brandInk shadow-lift">
        <div className="grain pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-brandInk/70">
              Aggregated this season · demo
            </p>
            <p className="tnum mt-2 text-[30px] font-bold leading-none tracking-tight">
              {formatQty(seasonQty)}
            </p>
            <p className="mt-2 text-[12.5px] text-brandInk/80">
              Across {members.length} farmer members &amp; {fpoLots.length} consolidated lots
            </p>
          </div>
          <span className="hero-chip">
            <ArrowUpRight className="h-3 w-3" /> +18%
          </span>
        </div>
        <div className="relative mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-brandInk/10 p-3">
            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-brandInk/70">
              Active members
            </p>
            <p className="tnum mt-1 text-[15px] font-bold">
              {activeMembers}/{members.length}
            </p>
          </div>
          <div className="rounded-2xl bg-brandInk/10 p-3">
            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-brandInk/70">
              Open buyer bids
            </p>
            <p className="tnum mt-1 text-[15px] font-bold">{openBids.length}</p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatTile
          label="Registered farmers"
          value={String(members.length)}
          hint="Mathura cluster"
        />
        <StatTile
          label="Aggregated produce"
          value={formatQty(aggregated)}
          hint="Member contributions"
          tone="success"
        />
        <StatTile
          label="Active lots"
          value={String(fpoLots.length)}
          hint="Consolidated & listed"
          tone="info"
        />
        <StatTile
          label="Open bids"
          value={String(openBids.length)}
          hint="From verified buyers"
          tone="accent"
        />
      </section>

      <section>
        <SectionHeader title="Quick actions" />
        <div className="mt-3 grid grid-cols-3 gap-2">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                type="button"
                onClick={action.onClick}
                className="flex flex-col items-center gap-1.5 rounded-2xl border border-line/70 bg-surface px-1 py-3 text-[11px] font-semibold shadow-card transition active:scale-95"
              >
                <span className="grid h-9 w-9 place-items-center rounded-full bg-mint text-brand dark:text-brandInk">
                  <Icon className="h-4 w-4" strokeWidth={2.2} />
                </span>
                {action.label}
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <SectionHeader title="Aggregation analytics" action={<DemoTag label="Mock" />} />
        <Card className="mt-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
            Monthly aggregation (qtl)
          </p>
          <TrendArea
            data={fpoAggregationTrend}
            gradientId="fpoAggregation"
            formatter={(value) => formatQty(value)}
          />
        </Card>
      </section>

      <section>
        <SectionHeader title="Grade distribution" />
        <Card className="mt-3 flex items-center gap-4">
          <div className="w-[132px] shrink-0">
            <GradeDonut data={gradeDistribution} />
          </div>
          <div className="flex flex-1 flex-col gap-2.5">
            {gradeDistribution.map((row, index) => (
              <div key={row.grade} className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    background: [
                      "rgb(var(--brand))",
                      "rgb(var(--info))",
                      "rgb(var(--accent))",
                      "rgb(var(--muted))",
                    ][index],
                  }}
                />
                <span className="flex-1 text-[12px] font-semibold">Grade {row.grade}</span>
                <span className="tnum text-[12px] font-bold">{row.value}%</span>
              </div>
            ))}
          </div>
        </Card>
      </section>

      <section>
        <SectionHeader
          title="Top contributors"
          action={
            <Link
              to="/fpo/members"
              className="text-[12px] font-semibold text-brand dark:text-mintStrong"
            >
              All members
            </Link>
          }
        />
        <Card className="mt-3 flex flex-col gap-3.5">
          {topContributors.map((member) => (
            <div key={member.id} className="flex items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-mint text-[12px] font-bold text-brand dark:text-brandInk">
                {member.name
                  .split(" ")
                  .map((part) => part[0])
                  .join("")
                  .slice(0, 2)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[13px] font-bold">{member.name}</p>
                  <p className="tnum shrink-0 text-[12px] font-bold">
                    {formatQty(member.contributionQuintal)}
                  </p>
                </div>
                <div className="mt-1.5">
                  <Progress value={(member.contributionQuintal / maxContribution) * 100} />
                </div>
                <p className="mt-1 text-[11px] capitalize text-muted">
                  {member.village} · {member.primaryCrop}
                </p>
              </div>
            </div>
          ))}
        </Card>
      </section>
    </div>
  );
}
