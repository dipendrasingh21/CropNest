import { ClipboardList, Gavel, LayoutGrid, PackagePlus, TrendingUp } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { TrendBars } from "../../components/charts";
import { ProduceCard } from "../../components/LotCard";
import { Badge, Card, DemoTag, SectionHeader, StatTile } from "../../components/ui";
import { buyerSpendTrend } from "../../data/mock";
import { compactINR, formatINR } from "../../lib/format";
import { useStore } from "../../store/store";

const marketActivity = [
  {
    id: "MA1",
    title: "Sharma Flour Mills bid ₹2,430/qtl",
    meta: "Sharbati wheat · LOT-1042 · 120 qtl",
    time: "2 h ago",
  },
  {
    id: "MA2",
    title: "New lot listed by Meena Devi",
    meta: "Bold-45 mustard · 90 qtl · Bharatpur",
    time: "5 h ago",
  },
  {
    id: "MA3",
    title: "FPO countered ₹2,460/qtl",
    meta: "Consolidated wheat lot CL-2101 · 640 qtl",
    time: "5 h ago",
  },
  {
    id: "MA4",
    title: "Price drop: Onion -3.2%",
    meta: "Agra mandi trend · Nashik Red",
    time: "1 d ago",
  },
];

export function BuyerHome() {
  const navigate = useNavigate();
  const { lots, bids, orders, savedLotIds } = useStore();

  const marketLots = lots.filter((lot) => lot.status !== "sold");
  const myBids = bids.filter((bid) => bid.myBid);
  const pendingBids = myBids.filter(
    (bid) => bid.status === "pending" || bid.status === "countered",
  ).length;
  const openOrders = orders.filter((order) => order.status !== "delivered").length;
  const spend = buyerSpendTrend[buyerSpendTrend.length - 1]?.value ?? 0;
  const featured = marketLots.filter((lot) => lot.status === "listed").slice(0, 2);

  const quickActions = [
    { label: "Marketplace", icon: LayoutGrid, onClick: () => navigate("/buyer/market") },
    { label: "My bids", icon: Gavel, onClick: () => navigate("/buyer/bids") },
    { label: "Orders", icon: ClipboardList, onClick: () => navigate("/buyer/orders") },
  ];

  return (
    <div className="flex flex-col gap-5">
      <section className="relative overflow-hidden rounded-card bg-brand p-5 text-brandInk shadow-lift">
        <div className="grain pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-brandInk/70">
              Spend this month · demo
            </p>
            <p className="tnum mt-2 text-[30px] font-bold leading-none tracking-tight">
              {compactINR(spend)}
            </p>
            <p className="mt-2 text-[12.5px] text-brandInk/80">
              {openOrders} open orders · {savedLotIds.length} lots shortlisted
            </p>
          </div>
          <span className="hero-chip">
            <TrendingUp className="h-3 w-3" /> Quality verified
          </span>
        </div>
        <div className="relative mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-brandInk/10 p-3">
            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-brandInk/70">
              Active requirements
            </p>
            <p className="tnum mt-1 text-[15px] font-bold">3</p>
          </div>
          <div className="rounded-2xl bg-brandInk/10 p-3">
            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-brandInk/70">
              Live lots
            </p>
            <p className="tnum mt-1 text-[15px] font-bold">{marketLots.length}</p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatTile
          label="Pending bids"
          value={String(pendingBids)}
          hint="Including counters"
          tone="accent"
        />
        <StatTile
          label="Confirmed orders"
          value={String(openOrders)}
          hint="Escrow simulated"
          tone="success"
        />
        <StatTile
          label="Shortlisted lots"
          value={String(savedLotIds.length)}
          hint="Saved for later"
          tone="info"
        />
        <StatTile
          label="Avg. moisture"
          value={`${
            Math.round(
              (marketLots.reduce((sum, lot) => sum + lot.moisturePct, 0) /
                Math.max(1, marketLots.length)) *
                10,
            ) / 10
          }%`}
          hint="Across live lots"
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
        <SectionHeader
          title="Fresh in the marketplace"
          action={
            <Link
              to="/buyer/market"
              className="text-[12px] font-semibold text-brand dark:text-mintStrong"
            >
              See all
            </Link>
          }
        />
        <div className="mt-3 flex flex-col gap-3">
          {featured.map((lot) => (
            <ProduceCard
              key={lot.id}
              lot={lot}
              onSelect={() => navigate(`/buyer/lots/${lot.id}`)}
            />
          ))}
        </div>
      </section>

      <section>
        <SectionHeader title="Spending overview" action={<DemoTag label="Mock" />} />
        <Card className="mt-3">
          <div className="flex items-baseline justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                Last 6 months
              </p>
              <p className="tnum mt-1 text-[20px] font-bold leading-none">
                {formatINR(buyerSpendTrend.reduce((sum, point) => sum + point.value, 0))}
              </p>
            </div>
            <Badge tone="info">
              <PackagePlus className="h-3 w-3" /> Agri sourcing
            </Badge>
          </div>
          <TrendBars data={buyerSpendTrend} formatter={compactINR} />
        </Card>
      </section>

      <section>
        <SectionHeader title="Marketplace activity" />
        <Card className="mt-3 flex flex-col gap-4">
          {marketActivity.map((item) => (
            <div key={item.id} className="flex gap-3">
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand" />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold leading-snug">{item.title}</p>
                <p className="mt-0.5 truncate text-[11.5px] text-muted">{item.meta}</p>
              </div>
              <span className="shrink-0 text-[11px] font-medium text-muted">{item.time}</span>
            </div>
          ))}
        </Card>
      </section>
    </div>
  );
}
