import { Download, ShieldCheck, Sprout } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { LotPassport } from "../../components/LotPassport";
import { Badge, Button, Card, EmptyState } from "../../components/ui";
import { crops, TODAY } from "../../data/mock";
import { downloadCsv } from "../../lib/csv";
import { cropImage, formatDate, formatINR, formatQty, gradeTone } from "../../lib/format";
import { useStore } from "../../store/store";
import type { ProduceLot } from "../../types";
import { DetailSection, InfoGrid, Timeline } from "./Detail";
import { Page } from "./Page";

export function LotPassportScreen({ source }: { source: "farmer" | "fpo" }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    lots,
    fpoLots,
    aggregations,
    qualityReports,
    moistureRecords,
    harvestRecords,
    fpoProfile,
    toast,
  } = useStore();

  const listPath = source === "farmer" ? "/farmer/lots" : "/fpo/lots";
  const consolidated = source === "fpo" ? fpoLots.find((item) => item.id === id) : undefined;
  const farmLot = source === "farmer" ? lots.find((item) => item.id === id) : undefined;
  const aggregation = consolidated
    ? aggregations.find((item) => item.lotId === consolidated.id || item.crop === consolidated.crop)
    : undefined;

  const lot: ProduceLot | undefined =
    farmLot ??
    (consolidated
      ? {
          id: consolidated.id,
          crop: consolidated.crop,
          variety: consolidated.variety,
          qtyQuintal: consolidated.qtyQuintal,
          grade: consolidated.grade,
          moisturePct: 10.6,
          pricePerQuintal: consolidated.pricePerQuintal,
          village: "Chhata",
          district: "Mathura, UP",
          ownerName: fpoProfile.name,
          ownerType: "fpo",
          verified: true,
          status: consolidated.status,
          harvestDate: TODAY,
        }
      : undefined);

  if (!lot) {
    return (
      <Page title="Lot passport" extraCrumbs={[{ label: "Lots", to: listPath }]}>
        <EmptyState
          icon={<ShieldCheck className="h-5 w-5" />}
          title="We couldn't find that lot"
          body="The lot may have been sold or belongs to a different workspace."
          action={
            <Button size="sm" onClick={() => navigate(listPath)}>
              Back to lots
            </Button>
          }
        />
      </Page>
    );
  }

  const report = qualityReports.find((item) => item.lotId === lot.id);
  const moisture = moistureRecords.find((item) => item.lotId === lot.id);
  const harvest = harvestRecords.find((item) => item.lotId === lot.id);

  const copy = () => {
    const text = `${lot.id} · CropNest lot passport`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => toast("Passport reference copied"))
        .catch(() => toast("Passport reference ready to share", "info"));
    } else {
      toast("Passport reference ready to share", "info");
    }
  };

  const download = () => {
    downloadCsv(`${lot.id}-passport`, [
      {
        Field: "Lot ID",
        Value: lot.id,
      },
      { Field: "Crop", Value: `${crops[lot.crop].label} (${lot.variety})` },
      { Field: "Quantity (qtl)", Value: lot.qtyQuintal },
      { Field: "Grade", Value: lot.grade },
      { Field: "Moisture (%)", Value: lot.moisturePct },
      { Field: "Price per qtl", Value: lot.pricePerQuintal },
      { Field: "Origin", Value: `${lot.village}, ${lot.district}` },
      { Field: "Owner", Value: lot.ownerName },
      { Field: "Harvest date", Value: lot.harvestDate },
      { Field: "Status", Value: lot.status },
      { Field: "Verified", Value: lot.verified ? "Yes" : "Pending" },
      { Field: "Storage", Value: lot.storageName ?? "Not stored" },
    ]);
  };

  const steps = [
    {
      label: "Harvest recorded",
      note: harvest
        ? `${harvest.method} harvest · ${formatQty(harvest.qtyQuintal)}`
        : `${formatQty(lot.qtyQuintal)} harvested`,
      time: formatDate(lot.harvestDate),
      done: true,
    },
    {
      label: "Quality & moisture assessed",
      note: report
        ? `Grade ${report.grade} · ${report.moisturePct}% moisture`
        : `Grade ${lot.grade} · ${lot.moisturePct}% moisture`,
      time: report ? formatDate(report.testDate) : formatDate(lot.harvestDate),
      done: true,
    },
    {
      label: "Lot passport issued",
      note: "Traceable QR credential generated",
      time: formatDate(TODAY),
      done: true,
    },
    {
      label: lot.verified ? "Verified by CropNest" : "Verification pending",
      note: lot.verified ? "Quality and origin checks passed" : "Awaiting manual verification",
      done: lot.verified,
    },
    {
      label:
        lot.status === "sold"
          ? "Sold to buyer"
          : lot.status === "in_storage"
            ? "In storage"
            : lot.status === "listed"
              ? "Listed on marketplace"
              : "Ready for listing",
      note:
        lot.storageName ??
        (lot.status === "listed" ? "Visible to verified buyers" : "Not listed yet"),
      done: lot.status !== "ready",
    },
  ];

  return (
    <Page
      title="Lot passport"
      subtitle={`${lot.id} · ${crops[lot.crop].label} ${lot.variety}`}
      extraCrumbs={[
        { label: source === "fpo" ? "Consolidated lots" : "My lots", to: listPath },
        { label: lot.id },
        { label: "Passport" },
      ]}
      action={
        <Button size="sm" variant="outline" onClick={download}>
          <Download className="h-4 w-4" /> Download passport
        </Button>
      }
    >
      <Card className="overflow-hidden p-0">
        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center lg:p-5">
          <img
            src={cropImage(lot.crop)}
            alt={`${crops[lot.crop].label} produce`}
            className="h-24 w-full rounded-2xl object-cover sm:h-20 sm:w-24"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              Traceable produce credential
            </p>
            <h2 className="mt-1 font-display text-[19px] font-extrabold leading-tight">
              {crops[lot.crop].label} · {lot.variety}
            </h2>
            <p className="mt-1 text-[12.5px] text-muted">
              {lot.village}, {lot.district} · owned by {lot.ownerName}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge tone={gradeTone[lot.grade]}>Grade {lot.grade}</Badge>
              <Badge tone="neutral">{formatQty(lot.qtyQuintal)}</Badge>
              <Badge tone="neutral">{lot.moisturePct}% moisture</Badge>
              <Badge tone="brand">{formatINR(lot.pricePerQuintal)}/qtl</Badge>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="flex flex-col gap-4">
          <div>
            <LotPassport lot={lot} onCopy={copy} />
          </div>
          <DetailSection title="Traceability">
            <InfoGrid
              items={[
                { label: "Lot ID", value: lot.id },
                { label: "Crop & variety", value: `${crops[lot.crop].label} · ${lot.variety}` },
                { label: "Quantity", value: formatQty(lot.qtyQuintal) },
                { label: "Harvest date", value: formatDate(lot.harvestDate) },
                { label: "Origin", value: `${lot.village}, ${lot.district}` },
                {
                  label: "Producer",
                  value: `${lot.ownerName} (${lot.ownerType === "fpo" ? "FPO" : "Farmer"})`,
                },
                { label: "Storage", value: lot.storageName ?? "Not stored yet" },
                { label: "Current status", value: lot.status.replace("_", " ") },
              ]}
            />
          </DetailSection>

          {source === "fpo" && aggregation ? (
            <DetailSection title="Provenance · member contributions">
              <div className="flex flex-col gap-2">
                {aggregation.contributors.map((contributor) => (
                  <div
                    key={contributor.memberId}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-surface2/70 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-surface text-brand shadow-card dark:text-mintStrong">
                        <Sprout className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-[12.5px] font-semibold">{contributor.memberName}</p>
                        <p className="text-[11px] text-muted">Member {contributor.memberId}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="tnum text-[12.5px] font-bold">
                        {formatQty(contributor.qtyQuintal)}
                      </p>
                      <Badge tone={gradeTone[contributor.grade]}>Grade {contributor.grade}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </DetailSection>
          ) : null}
        </div>

        <div className="flex flex-col gap-4">
          <DetailSection
            title="Quality report"
            action={
              report ? (
                <Badge
                  tone={
                    report.status === "passed"
                      ? "success"
                      : report.status === "review"
                        ? "warning"
                        : "danger"
                  }
                >
                  {report.status}
                </Badge>
              ) : undefined
            }
          >
            {report ? (
              <InfoGrid
                items={[
                  { label: "Grade", value: `Grade ${report.grade}` },
                  { label: "Moisture", value: `${report.moisturePct}%` },
                  { label: "Foreign matter", value: `${report.foreignMatterPct}%` },
                  {
                    label: "Protein",
                    value: report.proteinPct ? `${report.proteinPct}%` : "Not tested",
                  },
                  { label: "Lab", value: report.lab },
                  { label: "Tested on", value: formatDate(report.testDate) },
                  { label: "Inspector", value: report.inspector },
                  { label: "Report ID", value: report.id },
                ]}
              />
            ) : (
              <p className="rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] text-muted">
                No lab quality report is attached yet. Run the AI grade preview to generate one.
              </p>
            )}
            {report?.notes ? (
              <p className="mt-3 rounded-2xl bg-surface2/70 px-4 py-3 text-[12px] leading-relaxed text-muted">
                {report.notes}
              </p>
            ) : null}
          </DetailSection>

          <DetailSection title="Moisture & weight record">
            {moisture ? (
              <InfoGrid
                items={[
                  { label: "Moisture", value: `${moisture.moisturePct}%` },
                  { label: "Standard", value: `${moisture.standardPct}%` },
                  { label: "Weight", value: formatQty(moisture.weightQuintal) },
                  { label: "Location", value: moisture.location },
                  { label: "Device", value: moisture.device },
                  { label: "Recorded", value: formatDate(moisture.recordedAt) },
                ]}
              />
            ) : (
              <p className="rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] text-muted">
                No moisture reading recorded for this lot yet.
              </p>
            )}
          </DetailSection>

          <DetailSection title="Passport status">
            <Timeline steps={steps} />
          </DetailSection>
        </div>
      </div>
    </Page>
  );
}
