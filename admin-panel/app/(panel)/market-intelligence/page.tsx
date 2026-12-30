"use client";

import { ArrowDownRight, ArrowUpRight, Info } from "lucide-react";
import { useMemo, useState } from "react";
import { SummaryStrip } from "@/components/admin/directory";
import { AreaTrend, ComparisonBars, CHART } from "@/components/kit/charts";
import { ExportButton } from "@/components/kit/export-button";
import { SelectInput } from "@/components/kit/form";
import { DemoDataBadge, PageHeader } from "@/components/kit/page-header";
import { Card, CardHeader, DeltaPill, InfoNote } from "@/components/kit/primitives";
import { useAdmin } from "@/components/providers/admin-provider";
import { CROP_CATEGORIES, CROPS, priceTrends } from "@/lib/data";
import { marketMovers } from "@/lib/derive";
import { inr, num } from "@/lib/format";

const RANGE_OPTIONS = [
  { label: "Last 3 months", months: 3 },
  { label: "Last 6 months", months: 6 },
  { label: "Last 12 months", months: 12 },
];

export default function MarketIntelligencePage() {
  const { data } = useAdmin();
  const [category, setCategory] = useState("all");
  const [crop, setCrop] = useState<string>(CROPS[0].name);
  const [rangeLabel, setRangeLabel] = useState("Last 12 months");

  const categoryCrops = useMemo(
    () => CROPS.filter((c) => category === "all" || c.category === category),
    [category],
  );

  const activeCrop = categoryCrops.some((c) => c.name === crop)
    ? crop
    : (categoryCrops[0]?.name ?? CROPS[0].name);

  const trend = useMemo(() => {
    const months = RANGE_OPTIONS.find((r) => r.label === rangeLabel)?.months ?? 12;
    const full = priceTrends[activeCrop] ?? [];
    const sliced = full.slice(-months);
    return sliced.map((row, idx) => {
      const window = sliced.slice(Math.max(0, idx - 2), idx + 1);
      return {
        ...row,
        average: Math.round(window.reduce((s, r) => s + r.price, 0) / window.length),
      };
    });
  }, [activeCrop, rangeLabel]);

  const cropRows = useMemo(
    () =>
      data.market
        .filter((m) => m.crop === activeCrop)
        .slice()
        .sort((a, b) => b.modalPrice - a.modalPrice),
    [data.market, activeCrop],
  );
  const bandRows = useMemo(
    () =>
      data.market
        .filter((m) => category === "all" || m.category === category)
        .slice()
        .sort((a, b) => b.modalPrice - a.modalPrice),
    [data.market, category],
  );

  const avgModal = cropRows.length
    ? Math.round(cropRows.reduce((s, r) => s + r.modalPrice, 0) / cropRows.length)
    : 0;
  const avgChange = cropRows.length
    ? cropRows.reduce((s, r) => s + r.changePct, 0) / cropRows.length
    : 0;
  const totalArrivals = cropRows.reduce((s, r) => s + r.arrivals, 0);

  const movers = useMemo(() => marketMovers(data), [data]);
  const gainers = movers.slice(0, 4);
  const losers = movers.slice(-3).reverse();
  const demand = movers
    .slice()
    .sort((a, b) => b.arrivals - a.arrivals)
    .slice(0, 6);

  const priceExportRows = cropRows.map((r) => ({
    Crop: r.crop,
    Category: r.category,
    Mandi: r.mandi,
    State: r.state,
    "Min price (INR/qtl)": r.minPrice,
    "Modal price (INR/qtl)": r.modalPrice,
    "Max price (INR/qtl)": r.maxPrice,
    "Change (%)": r.changePct,
    "Arrivals (tonnes)": r.arrivals,
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Market intelligence"
        description="Mandi price discovery, crop-wise comparisons and demand signals that help farmers, FPOs and buyers price with confidence."
        meta={<DemoDataBadge />}
        actions={
          <>
            <div className="w-[150px]">
              <label htmlFor="mi-category" className="sr-only">
                Crop category
              </label>
              <SelectInput
                id="mi-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-9 text-[13px]"
              >
                <option value="all">All categories</option>
                {CROP_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </SelectInput>
            </div>
            <div className="w-[168px]">
              <label htmlFor="mi-crop" className="sr-only">
                Crop
              </label>
              <SelectInput
                id="mi-crop"
                value={activeCrop}
                onChange={(e) => setCrop(e.target.value)}
                className="h-9 text-[13px]"
              >
                {categoryCrops.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </SelectInput>
            </div>
          </>
        }
      />

      <InfoNote tone="warning" icon={<Info className="size-4" />}>
        Mandi prices below are clearly labelled{" "}
        <span className="font-semibold">demonstration data</span> generated for UI review. They do
        not reflect live Agmarknet feeds and should not be used for trading decisions.
      </InfoNote>

      <SummaryStrip
        items={[
          {
            label: `${activeCrop} modal price`,
            value: `${inr(avgModal)} / qtl`,
            tone: "brand",
            hint: `Average across ${cropRows.length} mandis`,
          },
          {
            label: "Weekly movement",
            value: `${avgChange >= 0 ? "+" : ""}${avgChange.toFixed(1)}%`,
            tone: avgChange >= 0 ? "brand" : "danger",
            hint: avgChange >= 0 ? "Prices firming up" : "Prices softening",
          },
          {
            label: "Monthly arrivals",
            value: `${num(totalArrivals)} t`,
            tone: "info",
            hint: "Total reported at tracked mandis",
          },
          {
            label: "Tracked mandis",
            value: String(new Set(data.market.map((m) => m.mandi)).size),
            hint: `${CROPS.length} crops · ${data.market.length} price rows`,
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title={`${activeCrop} — historical price trend`}
            description="Monthly modal price per quintal with a 3-month moving average"
            action={
              <div className="w-[168px]">
                <label htmlFor="mi-range" className="sr-only">
                  Date range
                </label>
                <SelectInput
                  id="mi-range"
                  value={rangeLabel}
                  onChange={(e) => setRangeLabel(e.target.value)}
                  className="h-9 text-[13px]"
                >
                  {RANGE_OPTIONS.map((r) => (
                    <option key={r.label} value={r.label}>
                      {r.label}
                    </option>
                  ))}
                </SelectInput>
              </div>
            }
          />
          <div className="flex flex-wrap items-center gap-4 px-5 pb-1 sm:px-6">
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="size-2 rounded-full" style={{ background: CHART.brand }} /> Modal
              price
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="size-2 rounded-full" style={{ background: CHART.dark }} /> 3-month
              average
            </span>
          </div>
          <div className="px-3 pb-4 sm:px-4">
            <AreaTrend
              data={trend}
              xKey="month"
              height={280}
              series={[
                { key: "price", label: "Modal price", color: CHART.brand },
                { key: "average", label: "3-month average", color: CHART.dark },
              ]}
              formatter={(value) => inr(value)}
              yFormatter={(value) =>
                value >= 1000 ? `₹${(value / 1000).toFixed(1)}K` : `₹${value}`
              }
              tooltipLabelSuffix="· per quintal"
            />
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Market movers"
            description="Change in modal price across tracked mandis"
          />
          <div className="space-y-4 px-5 pb-5 sm:px-6">
            <div>
              <p className="mb-2 text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
                Top gainers
              </p>
              <ul className="space-y-2">
                {gainers.map((m) => (
                  <li key={m.crop}>
                    <button
                      type="button"
                      onClick={() => {
                        setCategory("all");
                        setCrop(m.crop);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left transition hover:bg-secondary"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-medium text-foreground">
                          {m.crop}
                        </span>
                        <span className="num block text-[11px] text-muted-foreground">
                          {inr(m.avgPrice)} / qtl
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-ink">
                        <ArrowUpRight className="size-3.5" /> {m.changePct.toFixed(1)}%
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div className="border-t border-border pt-3">
              <p className="mb-2 text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
                Under pressure
              </p>
              <ul className="space-y-2">
                {losers.map((m) => (
                  <li key={m.crop}>
                    <button
                      type="button"
                      onClick={() => {
                        setCategory("all");
                        setCrop(m.crop);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left transition hover:bg-secondary"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-medium text-foreground">
                          {m.crop}
                        </span>
                        <span className="num block text-[11px] text-muted-foreground">
                          {inr(m.avgPrice)} / qtl
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-danger-ink">
                        <ArrowDownRight className="size-3.5" /> {Math.abs(m.changePct).toFixed(1)}%
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="overflow-hidden xl:col-span-2">
          <CardHeader
            title="Mandi-wise price comparison"
            description={`${category === "all" ? "All categories" : category} · sorted by modal price`}
            action={
              <ExportButton
                filename={`cropnest-market-prices-${activeCrop.toLowerCase().replace(/\s+/g, "-")}.csv`}
                rows={priceExportRows}
                toastTitle="Market prices exported"
                toastDescription={`${priceExportRows.length} mandi rows saved for ${activeCrop}.`}
              />
            }
          />
          <div className="scroll-slim scroll-fade-x overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="border-y border-border bg-subtle text-[11px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                  <th scope="col" className="px-5 py-2.5 sm:pl-6">
                    Crop
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Mandi
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Min
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Modal
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Max
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Change
                  </th>
                  <th scope="col" className="px-4 py-2.5 pr-5 text-right sm:pr-6">
                    Arrivals
                  </th>
                </tr>
              </thead>
              <tbody>
                {bandRows.slice(0, 12).map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-border/70 last:border-0 hover:bg-row-hover"
                  >
                    <td className="px-5 py-3 sm:pl-6">
                      <p className="text-[13px] font-medium text-foreground">{row.crop}</p>
                      <p className="text-[11px] text-muted-foreground">{row.category}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-[13px] text-foreground">{row.mandi}</p>
                      <p className="text-[11px] text-muted-foreground">{row.state}</p>
                    </td>
                    <td className="num px-4 py-3 text-right text-[13px] text-muted-foreground">
                      {inr(row.minPrice)}
                    </td>
                    <td className="num px-4 py-3 text-right text-[13px] font-semibold text-foreground">
                      {inr(row.modalPrice)}
                    </td>
                    <td className="num px-4 py-3 text-right text-[13px] text-muted-foreground">
                      {inr(row.maxPrice)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <DeltaPill value={row.changePct} />
                    </td>
                    <td className="num px-4 py-3 pr-5 text-right text-[13px] text-foreground sm:pr-6">
                      {num(row.arrivals)} t
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-t border-border px-5 py-3 text-xs text-muted-foreground sm:px-6">
            Showing {Math.min(12, bandRows.length)} of {bandRows.length} mandi price rows ·
            demonstration data
          </p>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Demand analytics" description="Monthly arrivals by crop (tonnes)" />
            <div className="px-5 pb-5 sm:px-6">
              <ComparisonBars
                rows={demand.map((d) => ({
                  label: d.crop,
                  value: d.arrivals,
                  hint: inr(d.avgPrice),
                }))}
                formatter={(v) => `${num(v)} t`}
              />
            </div>
          </Card>
          <Card>
            <CardHeader
              title="Market activity"
              description="Participation across mandis this month"
            />
            <ul className="space-y-3 px-5 pb-5 text-[13px] sm:px-6">
              {[
                {
                  label: "Active mandis",
                  value: String(new Set(data.market.map((m) => m.mandi)).size),
                },
                {
                  label: "Active buyers",
                  value: num(data.buyers.filter((b) => b.account === "Active").length),
                },
                {
                  label: "Crops with rising prices",
                  value: `${movers.filter((m) => m.changePct > 0).length} of ${movers.length}`,
                },
                {
                  label: "Highest arrivals",
                  value: `${demand[0]?.crop ?? "—"} · ${num(demand[0]?.arrivals ?? 0)} t`,
                },
              ].map((item) => (
                <li
                  key={item.label}
                  className="flex items-center justify-between gap-3 border-b border-border/70 pb-3 last:border-0 last:pb-0"
                >
                  <span className="text-muted-foreground">{item.label}</span>
                  <span className="num font-medium text-foreground">{item.value}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
