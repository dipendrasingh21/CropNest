import { Droplets, FlaskConical, Plus, ScanLine } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  Field,
  Progress,
  SelectInput,
  Sheet,
  StatTile,
  TextInput,
} from "../../components/ui";
import { cropKeys, crops, TODAY } from "../../data/mock";
import { formatDate, formatQty, gradeTone } from "../../lib/format";
import { useStore } from "../../store/store";
import type { CropKey, Grade, MoistureRecord, QualityReport } from "../../types";
import { DataTable, type DataColumn } from "../shared/DataTable";
import { InfoGrid } from "../shared/Detail";
import { Page } from "../shared/Page";
import { previewGrade } from "./FarmerLots";

const gradeBands: Array<{ grade: Grade; range: string; note: string }> = [
  { grade: "A+", range: "Moisture ≤ 10.5%", note: "Premium milling / export grade" },
  { grade: "A", range: "Moisture 10.6–12%", note: "Standard market grade" },
  { grade: "B", range: "Moisture 12.1–14%", note: "Acceptable, drying advised" },
  { grade: "C", range: "Moisture above 14%", note: "Needs drying before sale" },
];

/* ------------------------------- AI grade preview ------------------------------ */

export function AIGradePreview() {
  const navigate = useNavigate();
  const { lots, qualityReports, create, makeId, toast } = useStore();
  const [crop, setCrop] = useState<CropKey>("wheat");
  const [lotId, setLotId] = useState<string>("");
  const [moisture, setMoisture] = useState("10.4");
  const [foreignMatter, setForeignMatter] = useState("0.8");
  const [weight, setWeight] = useState("180");
  const [error, setError] = useState("");

  const moistureValue = Number(moisture);
  const foreignValue = Number(foreignMatter);
  const validMoisture = Number.isFinite(moistureValue) && moistureValue > 0 && moistureValue <= 40;
  const grade: Grade = validMoisture ? previewGrade(crop, moistureValue) : "C";
  const confidence = Math.min(
    98,
    68 +
      (validMoisture ? 12 : 0) +
      (foreignValue <= 2 ? 10 : foreignValue <= 4 ? 4 : 0) +
      (crop === "wheat" || crop === "rice" ? 6 : 2),
  );

  const factors = [
    {
      label: "Moisture content",
      value: validMoisture ? `${moistureValue}%` : "Enter value",
      status: !validMoisture
        ? "neutral"
        : moistureValue <= 12
          ? "success"
          : moistureValue <= 14
            ? "warning"
            : "danger",
    },
    {
      label: "Foreign matter",
      value: `${foreignValue || 0}%`,
      status: foreignValue <= 2 ? "success" : foreignValue <= 4 ? "warning" : "danger",
    },
    {
      label: "Sample weight",
      value: `${weight || 0} qtl`,
      status: Number(weight) > 0 ? "success" : "neutral",
    },
    { label: "Crop profile", value: crops[crop].label, status: "neutral" },
  ] as const;

  const save = () => {
    setError("");
    if (!validMoisture) {
      setError("Enter moisture between 1 and 40%.");
      return;
    }
    if (!Number.isFinite(foreignValue) || foreignValue < 0) {
      setError("Enter foreign matter between 0 and 100%.");
      return;
    }
    const report: QualityReport = {
      id: makeId(
        "QR",
        qualityReports.map((item) => item.id),
      ),
      lotId: lotId || "Unassigned",
      crop,
      variety: crops[crop].variety,
      grade,
      moisturePct: moistureValue,
      foreignMatterPct: foreignValue,
      testDate: TODAY,
      lab: "CropNest AI Lab",
      status: grade === "C" ? "review" : "passed",
      inspector: "AI Grading v2 (simulated)",
      notes: `Preview generated with ${moistureValue}% moisture and ${foreignValue}% foreign matter.`,
    };
    create("qualityReports", report);
    toast(`Quality report ${report.id} saved · Grade ${grade}`);
    navigate("/farmer/quality/reports");
  };

  return (
    <Page
      title="AI grade preview"
      subtitle="Estimate the grade of your produce from moisture and foreign matter before you list or store it."
    >
      <div className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
        <Card className="p-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-mint text-brand dark:text-mintStrong">
              <ScanLine className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[14px] font-bold">Sample details</p>
              <p className="text-[11.5px] text-muted">
                Grading is simulated for this frontend demo.
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
            <Field label="Crop">
              <SelectInput
                value={crop}
                onChange={(event) => {
                  setCrop(event.target.value as CropKey);
                  setLotId("");
                }}
              >
                {cropKeys.map((key) => (
                  <option key={key} value={key}>
                    {crops[key].label}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Variety" hint="Auto">
              <TextInput value={crops[crop].variety} readOnly className="text-muted" />
            </Field>
            <Field label="Link to lot" hint="Optional">
              <SelectInput value={lotId} onChange={(event) => setLotId(event.target.value)}>
                <option value="">Not linked</option>
                {lots
                  .filter((lot) => lot.mine)
                  .map((lot) => (
                    <option key={lot.id} value={lot.id}>
                      {lot.id} · {crops[lot.crop].label}
                    </option>
                  ))}
              </SelectInput>
            </Field>
            <Field label="Sample weight (qtl)">
              <TextInput
                inputMode="decimal"
                value={weight}
                onChange={(event) => setWeight(event.target.value)}
              />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Moisture (%)" hint={`${moisture || 0}%`} error={error}>
                <input
                  type="range"
                  min={6}
                  max={20}
                  step={0.1}
                  value={validMoisture ? moistureValue : 12}
                  onChange={(event) => {
                    setMoisture(event.target.value);
                    setError("");
                  }}
                  aria-label="Moisture percentage"
                  className="w-full accent-[rgb(var(--brand))]"
                />
                <div className="mt-2 flex items-center gap-2">
                  <TextInput
                    inputMode="decimal"
                    value={moisture}
                    onChange={(event) => {
                      setMoisture(event.target.value);
                      setError("");
                    }}
                    className="h-11 w-28 py-0"
                    aria-label="Moisture percent"
                  />
                  <span className="text-[12px] text-muted">
                    Drag the slider or type the value from your moisture meter.
                  </span>
                </div>
              </Field>
            </div>
            <Field label="Foreign matter (%)">
              <TextInput
                inputMode="decimal"
                value={foreignMatter}
                onChange={(event) => setForeignMatter(event.target.value)}
              />
            </Field>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={save}>
              <FlaskConical className="h-4 w-4" /> Save as quality report
            </Button>
            <Link
              to="/farmer/quality/reports"
              className="inline-flex h-11 items-center rounded-full border border-line bg-surface px-5 text-sm font-semibold text-ink transition hover:bg-surface2"
            >
              View reports
            </Link>
          </div>
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              Predicted grade
            </p>
            <div className="mt-2 flex items-end justify-between gap-3">
              <p className="font-display text-[46px] font-extrabold leading-none tracking-tight text-brand dark:text-mintStrong">
                {grade}
              </p>
              <Badge tone={gradeTone[grade]}>Grade {grade}</Badge>
            </div>
            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-[11.5px] text-muted">
                <span>Model confidence (simulated)</span>
                <span className="tnum font-semibold text-ink">{confidence}%</span>
              </div>
              <Progress value={confidence} />
            </div>
            <dl className="mt-4 flex flex-col gap-2.5">
              {factors.map((factor) => (
                <div
                  key={factor.label}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-surface2/70 px-3.5 py-2.5"
                >
                  <dt className="text-[12.5px] text-muted">{factor.label}</dt>
                  <dd className="flex items-center gap-2 text-[12.5px] font-semibold">
                    {factor.value}
                    <Badge
                      tone={
                        factor.status === "success"
                          ? "success"
                          : factor.status === "warning"
                            ? "warning"
                            : factor.status === "danger"
                              ? "danger"
                              : "neutral"
                      }
                    >
                      {factor.status === "neutral"
                        ? "Info"
                        : factor.status === "success"
                          ? "Good"
                          : factor.status === "warning"
                            ? "Watch"
                            : "High"}
                    </Badge>
                  </dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card className="p-5">
            <p className="text-[13px] font-bold">Grading bands</p>
            <div className="mt-3 flex flex-col gap-2">
              {gradeBands.map((band) => (
                <div
                  key={band.grade}
                  className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 ${
                    band.grade === grade ? "border-mintStrong bg-mint/40" : "border-line/70"
                  }`}
                >
                  <div>
                    <p className="text-[12.5px] font-semibold">Grade {band.grade}</p>
                    <p className="text-[11px] text-muted">{band.note}</p>
                  </div>
                  <span className="text-[11.5px] font-semibold text-muted">{band.range}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </Page>
  );
}

/* -------------------------------- Quality reports ------------------------------- */

export function QualityReports() {
  const navigate = useNavigate();
  const { qualityReports, update, remove, toast } = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = qualityReports.find((item) => item.id === selectedId) ?? null;

  const passed = qualityReports.filter((item) => item.status === "passed").length;
  const review = qualityReports.filter((item) => item.status === "review").length;
  const failed = qualityReports.filter((item) => item.status === "failed").length;

  const columns: DataColumn<QualityReport>[] = [
    {
      key: "lotId",
      header: "Report",
      primary: true,
      render: (row) => (
        <div>
          <p className="text-[13px] font-semibold">
            {crops[row.crop].label} · {row.variety}
          </p>
          <p className="text-[11px] text-muted">
            {row.id} · lot {row.lotId}
          </p>
        </div>
      ),
      sortValue: (row) => row.lotId,
    },
    {
      key: "grade",
      header: "Grade",
      render: (row) => <Badge tone={gradeTone[row.grade]}>Grade {row.grade}</Badge>,
      sortValue: (row) => row.grade,
    },
    {
      key: "moisturePct",
      header: "Moisture",
      render: (row) => <span className="tnum">{row.moisturePct}%</span>,
      sortValue: (row) => row.moisturePct,
    },
    {
      key: "foreignMatterPct",
      header: "Foreign matter",
      render: (row) => <span className="tnum">{row.foreignMatterPct}%</span>,
      sortValue: (row) => row.foreignMatterPct,
    },
    {
      key: "testDate",
      header: "Tested",
      render: (row) => <span className="tnum text-[12.5px]">{formatDate(row.testDate)}</span>,
      sortValue: (row) => row.testDate,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge
          tone={
            row.status === "passed" ? "success" : row.status === "review" ? "warning" : "danger"
          }
        >
          {row.status === "passed" ? "Passed" : row.status === "review" ? "Needs review" : "Failed"}
        </Badge>
      ),
      sortValue: (row) => row.status,
    },
  ];

  return (
    <Page
      title="Quality reports"
      subtitle="AI-assisted grading reports attached to your produce lots."
      action={
        <Button size="sm" onClick={() => navigate("/farmer/quality/grade-preview")}>
          <ScanLine className="h-4 w-4" /> Run grade preview
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Reports"
          value={String(qualityReports.length)}
          hint="All lots tested"
          icon={<FlaskConical className="h-4 w-4" />}
        />
        <StatTile label="Passed" value={String(passed)} hint="Ready to sell" tone="success" />
        <StatTile
          label="Needs review"
          value={String(review)}
          hint="Manual check advised"
          tone="accent"
        />
        <StatTile label="Failed" value={String(failed)} hint="Below threshold" tone="info" />
      </div>

      <DataTable
        rows={qualityReports}
        columns={columns}
        rowKey={(row) => row.id}
        onRowClick={(row) => setSelectedId(row.id)}
        searchText={(row) =>
          `${row.id} ${row.lotId} ${crops[row.crop].label} ${row.status} ${row.grade}`
        }
        searchPlaceholder="Search report, lot or crop"
        filters={[
          {
            key: "status",
            label: "statuses",
            options: [
              { value: "passed", label: "Passed" },
              { value: "review", label: "Needs review" },
              { value: "failed", label: "Failed" },
            ],
            getValue: (row) => row.status,
          },
        ]}
        exportName="farmer-quality-reports"
        empty={{
          title: "No quality reports yet",
          body: "Run the AI grade preview on a harvest or lot to generate your first report.",
          action: (
            <Button size="sm" onClick={() => navigate("/farmer/quality/grade-preview")}>
              Run grade preview
            </Button>
          ),
        }}
      />

      <Sheet
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `Quality report ${selected.id}` : "Quality report"}
        subtitle={selected ? `${crops[selected.crop].label} ${selected.variety}` : undefined}
      >
        {selected ? (
          <div className="flex flex-col gap-4">
            <InfoGrid
              items={[
                { label: "Lot", value: selected.lotId },
                {
                  label: "Grade",
                  value: <Badge tone={gradeTone[selected.grade]}>Grade {selected.grade}</Badge>,
                },
                { label: "Moisture", value: `${selected.moisturePct}%` },
                { label: "Foreign matter", value: `${selected.foreignMatterPct}%` },
                {
                  label: "Protein",
                  value: selected.proteinPct ? `${selected.proteinPct}%` : "Not tested",
                },
                { label: "Tested on", value: formatDate(selected.testDate) },
                { label: "Lab", value: selected.lab },
                { label: "Inspector", value: selected.inspector },
              ]}
            />
            {selected.notes ? (
              <p className="rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] leading-relaxed text-muted">
                {selected.notes}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {selected.status === "review" ? (
                <Button
                  size="sm"
                  onClick={() => {
                    update("qualityReports", selected.id, {
                      status: "passed",
                      notes: `${selected.notes ?? ""} Reviewed and approved.`.trim(),
                    });
                    toast("Report marked as passed");
                  }}
                >
                  Approve report
                </Button>
              ) : null}
              {selected.lotId.startsWith("LOT-") ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate(`/farmer/lots/${selected.lotId}/passport`)}
                >
                  View lot passport
                </Button>
              ) : null}
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  remove("qualityReports", selected.id);
                  toast("Report deleted", "info");
                  setSelectedId(null);
                }}
              >
                Delete report
              </Button>
            </div>
          </div>
        ) : null}
      </Sheet>
    </Page>
  );
}

/* ------------------------- Moisture & weight records ------------------------- */

export function MoistureRecords() {
  const navigate = useNavigate();
  const { moistureRecords, lots, create, makeId, toast } = useStore();
  const [open, setOpen] = useState(false);
  const [lotId, setLotId] = useState("");
  const [moisture, setMoisture] = useState("");
  const [weight, setWeight] = useState("");
  const [location, setLocation] = useState("");
  const [device, setDevice] = useState("Moisture Pro M-12");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const avgMoisture =
    moistureRecords.length > 0
      ? moistureRecords.reduce((sum, item) => sum + item.moisturePct, 0) / moistureRecords.length
      : 0;
  const okCount = moistureRecords.filter((item) => item.status === "ok").length;
  const totalWeight = moistureRecords.reduce((sum, item) => sum + item.weightQuintal, 0);
  const selectedLot = lots.find((lot) => lot.id === lotId);

  const statusTone = { ok: "success", high: "danger", low: "info" } as const;
  const statusLabel = {
    ok: "Within standard",
    high: "Above standard",
    low: "Below standard",
  } as const;

  const columns: DataColumn<MoistureRecord>[] = [
    {
      key: "lotId",
      header: "Record",
      primary: true,
      render: (row) => (
        <div>
          <p className="text-[13px] font-semibold">
            {crops[row.crop].label} · {row.lotId}
          </p>
          <p className="text-[11px] text-muted">
            {row.id} · {row.device}
          </p>
        </div>
      ),
      sortValue: (row) => row.lotId,
    },
    {
      key: "moisturePct",
      header: "Moisture",
      render: (row) => (
        <span
          className={`tnum font-semibold ${row.status === "high" ? "text-danger" : "text-ink"}`}
        >
          {row.moisturePct}% <span className="font-normal text-muted">/ {row.standardPct}%</span>
        </span>
      ),
      sortValue: (row) => row.moisturePct,
    },
    {
      key: "weightQuintal",
      header: "Weight",
      render: (row) => <span className="tnum">{formatQty(row.weightQuintal)}</span>,
      sortValue: (row) => row.weightQuintal,
    },
    {
      key: "location",
      header: "Location",
      render: (row) => <span className="text-[12.5px]">{row.location}</span>,
      sortValue: (row) => row.location,
    },
    {
      key: "recordedAt",
      header: "Recorded",
      render: (row) => <span className="tnum text-[12.5px]">{formatDate(row.recordedAt)}</span>,
      sortValue: (row) => row.recordedAt,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <Badge tone={statusTone[row.status]}>{statusLabel[row.status]}</Badge>,
      sortValue: (row) => row.status,
    },
  ];

  const submit = () => {
    const next: Record<string, string> = {};
    const moistureValue = Number(moisture);
    const weightValue = Number(weight);
    if (!lotId) next.lotId = "Choose the lot you measured";
    if (!Number.isFinite(moistureValue) || moistureValue <= 0 || moistureValue > 40)
      next.moisture = "Enter moisture between 1 and 40%";
    if (!Number.isFinite(weightValue) || weightValue <= 0) next.weight = "Enter weight above 0 qtl";
    if (!location.trim()) next.location = "Add where the measurement was taken";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const standard = 12;
    const record: MoistureRecord = {
      id: makeId(
        "MR",
        moistureRecords.map((item) => item.id),
      ),
      lotId,
      crop: selectedLot?.crop ?? "wheat",
      location: location.trim(),
      moisturePct: moistureValue,
      standardPct: standard,
      weightQuintal: weightValue,
      recordedAt: TODAY,
      device: device.trim() || "Moisture meter",
      status: moistureValue > standard + 0.5 ? "high" : moistureValue < standard - 3 ? "low" : "ok",
    };
    create("moistureRecords", record);
    toast(`Moisture reading ${record.id} saved`);
    setOpen(false);
    setLotId("");
    setMoisture("");
    setWeight("");
    setLocation("");
  };

  return (
    <Page
      title="Moisture & weight records"
      subtitle="Track moisture readings and sample weights across lots, chambers and storage transfers."
      action={
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> Add reading
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Average moisture"
          value={`${avgMoisture.toFixed(1)}%`}
          hint="Across recorded readings"
          icon={<Droplets className="h-4 w-4" />}
        />
        <StatTile
          label="Within standard"
          value={`${okCount}/${moistureRecords.length}`}
          hint="Readings at or below 12.5%"
          tone="success"
        />
        <StatTile
          label="Weight recorded"
          value={formatQty(totalWeight)}
          hint="Total weighed quantity"
          tone="info"
        />
        <StatTile
          label="Readings"
          value={String(moistureRecords.length)}
          hint="All devices"
          tone="accent"
        />
      </div>

      <Card className="p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[13px] font-bold">Moisture vs standard (12%)</p>
            <p className="text-[11.5px] text-muted">
              Each bar is one reading. Red flags indicate drying needed.
            </p>
          </div>
          <Badge tone="neutral">Mock data</Badge>
        </div>
        <div className="mt-4 flex flex-col gap-3">
          {moistureRecords.slice(0, 6).map((record) => {
            const pct = Math.min(100, Math.round((record.moisturePct / 16) * 100));
            const over = record.moisturePct > record.standardPct;
            return (
              <div key={record.id}>
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="font-semibold">
                    {record.lotId} · {crops[record.crop].label}
                  </span>
                  <span className={`tnum font-semibold ${over ? "text-danger" : "text-ink"}`}>
                    {record.moisturePct}%
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-mint">
                  <div
                    className={`h-full rounded-full ${over ? "bg-danger" : "bg-brand"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <DataTable
        rows={moistureRecords}
        columns={columns}
        rowKey={(row) => row.id}
        searchText={(row) => `${row.id} ${row.lotId} ${crops[row.crop].label} ${row.location}`}
        searchPlaceholder="Search lot, crop or location"
        filters={[
          {
            key: "status",
            label: "statuses",
            options: [
              { value: "ok", label: "Within standard" },
              { value: "high", label: "Above standard" },
              { value: "low", label: "Below standard" },
            ],
            getValue: (row) => row.status,
          },
        ]}
        exportName="moisture-weight-records"
        empty={{
          title: "No moisture readings yet",
          body: "Add a reading after weighing your lot to keep moisture and weight history.",
          action: (
            <Button size="sm" onClick={() => setOpen(true)}>
              Add reading
            </Button>
          ),
        }}
      />

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Add moisture & weight reading"
        subtitle="Readings are saved to the lot and its traceability record."
      >
        <div className="flex flex-col gap-3.5">
          <Field label="Lot" error={errors.lotId}>
            <SelectInput value={lotId} onChange={(event) => setLotId(event.target.value)}>
              <option value="">Select a lot</option>
              {lots.map((lot) => (
                <option key={lot.id} value={lot.id}>
                  {lot.id} · {crops[lot.crop].label} {lot.variety}
                </option>
              ))}
            </SelectInput>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Moisture (%)" error={errors.moisture}>
              <TextInput
                inputMode="decimal"
                value={moisture}
                onChange={(event) => setMoisture(event.target.value)}
                placeholder="e.g. 11.2"
              />
            </Field>
            <Field label="Weight (qtl)" error={errors.weight}>
              <TextInput
                inputMode="decimal"
                value={weight}
                onChange={(event) => setWeight(event.target.value)}
                placeholder="e.g. 180"
              />
            </Field>
          </div>
          <Field label="Location" error={errors.location}>
            <TextInput
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="e.g. Chamber 1 · Cold"
            />
          </Field>
          <Field label="Device">
            <TextInput value={device} onChange={(event) => setDevice(event.target.value)} />
          </Field>
          <Button full size="lg" onClick={submit}>
            Save reading
          </Button>
        </div>
      </Sheet>

      <div className="flex items-center justify-between gap-3 rounded-card border border-line/70 bg-surface p-4 shadow-card">
        <p className="text-[12.5px] text-muted">
          Need to check a new harvest? Generate an AI grade preview and attach a quality report.
        </p>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => navigate("/farmer/quality/grade-preview")}
        >
          Grade preview
        </Button>
      </div>
    </Page>
  );
}
