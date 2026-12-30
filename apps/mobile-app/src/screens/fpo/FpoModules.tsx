import {
  CalendarRange,
  CheckCircle2,
  CircleDollarSign,
  Layers,
  Plus,
  ScanLine,
  Search,
  Tractor,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { GradeDonut, TrendArea, TrendBars } from "../../components/charts";
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  Field,
  Progress,
  SelectInput,
  Sheet,
  StatTile,
  TextInput,
} from "../../components/ui";
import { cropKeys, crops, fpoAggregationTrend, gradeDistribution, TODAY } from "../../data/mock";
import { downloadCsv } from "../../lib/csv";
import { addDays, formatDate, formatINR, formatQty, gradeTone } from "../../lib/format";
import { useStore } from "../../store/store";
import type { Aggregation, ConsolidatedLot, CropKey, Grade, QualityCheck } from "../../types";
import { DataTable, type DataColumn } from "../shared/DataTable";
import { DetailSection, InfoGrid } from "../shared/Detail";
import { FormFields, useForm, type FormField } from "../shared/Form";
import { Page } from "../shared/Page";
import { PageSkeleton, useLoading } from "../shared/Skeletons";

const cropOptions = cropKeys.map((key) => ({ value: key, label: crops[key].label }));
const gradeOptions = ["A+", "A", "B", "C"].map((grade) => ({
  value: grade,
  label: `Grade ${grade}`,
}));

const aggregationTone: Record<
  Aggregation["status"],
  "info" | "warning" | "brand" | "accent" | "success"
> = {
  collecting: "info",
  quality_check: "warning",
  ready: "brand",
  listed: "accent",
  sold: "success",
};

const aggregationLabel: Record<Aggregation["status"], string> = {
  collecting: "Collecting",
  quality_check: "Quality check",
  ready: "Ready to list",
  listed: "Listed",
  sold: "Sold",
};

const lotTone: Record<ConsolidatedLot["status"], "success" | "info" | "accent" | "neutral"> = {
  ready: "success",
  in_storage: "info",
  listed: "accent",
  sold: "neutral",
};

/* ------------------------------- Member details ------------------------------- */

export function FpoMemberDetailsScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { members, aggregations, updateMember, toast } = useStore();
  const member = members.find((item) => item.id === id);
  const [editOpen, setEditOpen] = useState(false);

  const fields = useMemo<FormField[]>(
    () => [
      { name: "name", label: "Member name", required: true, span: 2 },
      { name: "village", label: "Village", required: true },
      {
        name: "primaryCrop",
        label: "Primary crop",
        type: "select",
        required: true,
        options: cropOptions,
      },
      {
        name: "contributionQuintal",
        label: "Contribution (qtl)",
        type: "number",
        required: true,
        min: 0,
      },
      {
        name: "grade",
        label: "Usual grade",
        type: "select",
        required: true,
        options: gradeOptions,
      },
    ],
    [],
  );

  const form = useForm(
    {
      name: member?.name ?? "",
      village: member?.village ?? "",
      primaryCrop: member?.primaryCrop ?? "wheat",
      contributionQuintal: member ? String(member.contributionQuintal) : "",
      grade: member?.grade ?? "A",
    },
    fields,
  );

  if (!member) {
    return (
      <Page title="Member not found" extraCrumbs={[{ label: "Members", to: "/fpo/members" }]}>
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="We couldn't find that member"
          body="The member may have been removed from your FPO."
          action={
            <Button size="sm" onClick={() => navigate("/fpo/members")}>
              Back to members
            </Button>
          }
        />
      </Page>
    );
  }

  const contributions = aggregations.flatMap((aggregation) =>
    aggregation.contributors
      .filter((contributor) => contributor.memberId === member.id)
      .map((contributor) => ({
        id: `${aggregation.id}-${contributor.memberId}`,
        pool: aggregation.name,
        aggregationId: aggregation.id,
        qty: contributor.qtyQuintal,
        grade: contributor.grade,
        status: aggregation.status,
      })),
  );
  const totalContributed = contributions.reduce((sum, item) => sum + item.qty, 0);

  const saveEdit = () => {
    if (!form.validate()) return;
    updateMember(member.id, {
      name: form.values.name.trim(),
      village: form.values.village.trim(),
      primaryCrop: form.values.primaryCrop as CropKey,
      contributionQuintal: Number(form.values.contributionQuintal),
      grade: form.values.grade as Grade,
    });
    toast(`${form.values.name.trim()} updated`);
    setEditOpen(false);
  };

  return (
    <Page
      title={member.name}
      subtitle={`${member.village} · primary crop ${crops[member.primaryCrop].label} · member ${member.id}`}
      extraCrumbs={[{ label: "Members", to: "/fpo/members" }, { label: member.name }]}
      action={
        <>
          <Badge tone={member.active ? "success" : "neutral"}>
            {member.active ? "Active member" : "Inactive"}
          </Badge>
          <Button size="sm" variant="outline" onClick={() => setEditOpen(true)}>
            Edit member
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Season contribution"
          value={formatQty(member.contributionQuintal)}
          hint="Declared this season"
          icon={<Users className="h-4 w-4" />}
        />
        <StatTile
          label="Pooled via FPO"
          value={formatQty(totalContributed)}
          hint={`${contributions.length} aggregation pools`}
          tone="info"
          icon={<Layers className="h-4 w-4" />}
        />
        <StatTile
          label="Usual grade"
          value={`Grade ${member.grade}`}
          hint="Historic quality"
          tone="accent"
        />
        <StatTile
          label="Primary crop"
          value={crops[member.primaryCrop].label}
          hint={member.village}
          tone="success"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
        <DetailSection title="Member profile">
          <InfoGrid
            items={[
              { label: "Member ID", value: member.id },
              { label: "Village", value: member.village },
              { label: "Primary crop", value: crops[member.primaryCrop].label },
              { label: "Season contribution", value: formatQty(member.contributionQuintal) },
              { label: "Usual grade", value: `Grade ${member.grade}` },
              { label: "Status", value: member.active ? "Active" : "Inactive" },
            ]}
          />
          <div className="mt-4 flex flex-wrap gap-2 border-t border-line/60 pt-4">
            <Button
              variant={member.active ? "outline" : "primary"}
              onClick={() => {
                updateMember(member.id, { active: !member.active });
                toast(
                  member.active ? `${member.name} marked inactive` : `${member.name} reactivated`,
                  "info",
                );
              }}
            >
              {member.active ? "Mark inactive" : "Reactivate member"}
            </Button>
            <Button variant="outline" onClick={() => navigate("/fpo/directory")}>
              Farmer directory
            </Button>
            <Button variant="outline" onClick={() => navigate("/fpo/members")}>
              All members
            </Button>
          </div>
        </DetailSection>

        <DetailSection title="Pool contributions">
          {contributions.length === 0 ? (
            <p className="rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] text-muted">
              No aggregation contributions recorded yet. Add this member to a crop pool from
              Aggregation details.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {contributions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(`/fpo/aggregation/${item.aggregationId}`)}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-line/70 p-3 text-left transition hover:bg-surface2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-semibold">{item.pool}</p>
                    <p className="tnum text-[11px] text-muted">{formatQty(item.qty)} contributed</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge tone={gradeTone[item.grade]}>Grade {item.grade}</Badge>
                    <Badge tone={aggregationTone[item.status]}>
                      {aggregationLabel[item.status]}
                    </Badge>
                  </div>
                </button>
              ))}
            </div>
          )}
        </DetailSection>
      </div>

      <Sheet
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit member"
        subtitle={member.name}
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            saveEdit();
          }}
        >
          <FormFields
            fields={fields}
            values={form.values}
            errors={form.errors}
            onChange={form.setValue}
          />
          <Button type="submit" full size="lg">
            Save member
          </Button>
        </form>
      </Sheet>
    </Page>
  );
}

/* -------------------------------- Farmer directory ------------------------------ */

export function FarmerDirectoryScreen() {
  const navigate = useNavigate();
  const { members } = useStore();
  const [query, setQuery] = useState("");
  const [cropFilter, setCropFilter] = useState("all");

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return members.filter((member) => {
      const matchesCrop = cropFilter === "all" || member.primaryCrop === cropFilter;
      const haystack =
        `${member.name} ${member.village} ${crops[member.primaryCrop].label}`.toLowerCase();
      return matchesCrop && (!needle || haystack.includes(needle));
    });
  }, [members, query, cropFilter]);

  const villages = new Set(members.map((member) => member.village)).size;
  const active = members.filter((member) => member.active).length;

  return (
    <Page
      title="Farmer directory"
      subtitle="Searchable directory of every FPO member with village, primary crop and contribution."
      action={
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            downloadCsv(
              "fpo-farmer-directory",
              filtered.map((member) => ({
                Member: member.name,
                Village: member.village,
                Crop: crops[member.primaryCrop].label,
                "Contribution (qtl)": member.contributionQuintal,
                Grade: member.grade,
                Status: member.active ? "Active" : "Inactive",
              })),
            )
          }
        >
          Export CSV
        </Button>
      }
    >
      <div className="grid grid-cols-3 gap-3">
        <StatTile
          label="Members"
          value={String(members.length)}
          hint={`${active} active`}
          icon={<Users className="h-4 w-4" />}
        />
        <StatTile label="Villages" value={String(villages)} hint="Coverage" tone="info" />
        <StatTile
          label="Contribution"
          value={formatQty(members.reduce((sum, member) => sum + member.contributionQuintal, 0))}
          hint="Declared this season"
          tone="accent"
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <TextInput
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search member, village or crop"
            aria-label="Search farmer directory"
            className="pl-10"
          />
        </div>
      </div>

      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <Chip active={cropFilter === "all"} onClick={() => setCropFilter("all")}>
          All crops
        </Chip>
        {cropKeys.map((key) => (
          <Chip key={key} active={cropFilter === key} onClick={() => setCropFilter(key)}>
            {crops[key].label}
          </Chip>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No members match"
          body="Try another village, name or crop filter."
          action={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setQuery("");
                setCropFilter("all");
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((member) => (
            <Card key={member.id} className="flex flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-bold">{member.name}</p>
                  <p className="text-[11.5px] text-muted">
                    {member.village} · {crops[member.primaryCrop].label}
                  </p>
                </div>
                <Badge tone={member.active ? "success" : "neutral"}>
                  {member.active ? "Active" : "Inactive"}
                </Badge>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                    Contribution
                  </p>
                  <p className="tnum text-[14px] font-bold">
                    {formatQty(member.contributionQuintal)}
                  </p>
                </div>
                <Badge tone={gradeTone[member.grade]}>Grade {member.grade}</Badge>
              </div>
              <div className="mt-3 border-t border-line/60 pt-3">
                <Button
                  size="sm"
                  variant="secondary"
                  full
                  onClick={() => navigate(`/fpo/members/${member.id}`)}
                >
                  View member
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}

/* ---------------------------------- FPO farms ---------------------------------- */

export function FpoFarmsScreen() {
  const navigate = useNavigate();
  const { farms, cropRecords } = useStore();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = farms.find((farm) => farm.id === selectedId) ?? null;

  const filtered = farms.filter((farm) => {
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return `${farm.name} ${farm.ownerName} ${farm.village} ${farm.district}`
      .toLowerCase()
      .includes(needle);
  });

  const totalAcres = farms.reduce((sum, farm) => sum + farm.areaAcres, 0);
  const activeCycles = cropRecords.filter((cycle) => cycle.status === "active").length;
  const villages = new Set(farms.map((farm) => farm.village)).size;

  return (
    <Page
      title="Farm management"
      subtitle="Member farms mapped to your FPO, with area, irrigation and crop cycles."
      action={
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            downloadCsv(
              "fpo-farms",
              filtered.map((farm) => ({
                Farm: farm.name,
                Owner: farm.ownerName,
                Village: farm.village,
                "Area (acres)": farm.areaAcres,
                Irrigation: farm.irrigation,
                Crops: farm.crops.map((crop) => crops[crop].label).join(", "),
              })),
            )
          }
        >
          Export CSV
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Member farms"
          value={String(farms.length)}
          hint={`${villages} villages`}
          icon={<Tractor className="h-4 w-4" />}
        />
        <StatTile
          label="Total area"
          value={`${totalAcres.toFixed(1)} ac`}
          hint="Across member farms"
          tone="info"
        />
        <StatTile
          label="Active crop cycles"
          value={String(activeCycles)}
          hint="Sown or growing"
          tone="accent"
        />
        <StatTile
          label="Owners"
          value={String(new Set(farms.map((farm) => farm.ownerName)).size)}
          hint="Member farmers"
          tone="success"
        />
      </div>

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
        <TextInput
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search farm, owner or village"
          aria-label="Search member farms"
          className="pl-10"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Tractor className="h-5 w-5" />}
          title="No member farms found"
          body="Try another owner or village to locate a member farm."
          action={
            <Button size="sm" variant="secondary" onClick={() => setQuery("")}>
              Clear search
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((farm) => {
            const cycles = cropRecords.filter((cycle) => cycle.farmId === farm.id);
            const active = cycles.filter((cycle) => cycle.status === "active").length;
            return (
              <Card key={farm.id} className="flex flex-col p-4">
                <div className="flex items-start gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-mint text-brand dark:text-mintStrong">
                    <Tractor className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-bold">{farm.name}</p>
                    <p className="truncate text-[11.5px] text-muted">
                      {farm.ownerName} · {farm.village}
                    </p>
                  </div>
                  <Badge tone="neutral">{farm.areaAcres} ac</Badge>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Badge tone="info">{farm.irrigation}</Badge>
                  <Badge tone="neutral">{farm.soilType}</Badge>
                  {farm.crops.map((crop) => (
                    <Badge key={crop} tone="brand">
                      {crops[crop].label}
                    </Badge>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/60 pt-3">
                  <span className="tnum text-[11.5px] text-muted">
                    {cycles.length} crop cycles · {active} active
                  </span>
                  <Button size="sm" variant="secondary" onClick={() => setSelectedId(farm.id)}>
                    View cycles
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Sheet
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected?.name ?? "Farm"}
        subtitle={
          selected ? `${selected.ownerName} · ${selected.village}, ${selected.district}` : undefined
        }
      >
        {selected ? (
          <div className="flex flex-col gap-4">
            <InfoGrid
              items={[
                { label: "Khasra", value: selected.khasraNo },
                { label: "Area", value: `${selected.areaAcres} acres` },
                { label: "Soil", value: selected.soilType },
                { label: "Irrigation", value: selected.irrigation },
                { label: "Owner", value: selected.ownerName },
                { label: "Added", value: formatDate(selected.createdAt) },
              ]}
            />
            <div>
              <p className="mb-2 text-[13px] font-bold">Crop cycles</p>
              {cropRecords.filter((cycle) => cycle.farmId === selected.id).length === 0 ? (
                <p className="rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] text-muted">
                  No crop cycles recorded for this farm yet.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {cropRecords
                    .filter((cycle) => cycle.farmId === selected.id)
                    .map((cycle) => (
                      <div
                        key={cycle.id}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-line/70 p-3"
                      >
                        <div>
                          <p className="text-[12.5px] font-semibold">
                            {crops[cycle.crop].label} · {cycle.variety}
                          </p>
                          <p className="tnum text-[11px] text-muted">
                            {cycle.season} · {cycle.areaAcres} ac · expected{" "}
                            {formatQty(cycle.expectedQtyQuintal)}
                          </p>
                        </div>
                        <Badge tone={cycle.status === "active" ? "info" : "neutral"}>
                          {cycle.stage}
                        </Badge>
                      </div>
                    ))}
                </div>
              )}
            </div>
            <Button size="sm" variant="outline" onClick={() => navigate("/fpo/directory")}>
              Farmer directory
            </Button>
          </div>
        ) : null}
      </Sheet>
    </Page>
  );
}

/* --------------------------------- Aggregation --------------------------------- */

export function AggregationListScreen() {
  const navigate = useNavigate();
  const { aggregations } = useStore();

  const totalAggregated = aggregations.reduce((sum, item) => sum + item.aggregatedQuintal, 0);
  const activePools = aggregations.filter((item) => item.status !== "sold").length;
  const avgPrice =
    aggregations.length > 0
      ? Math.round(
          aggregations.reduce((sum, item) => sum + item.pricePerQuintal, 0) / aggregations.length,
        )
      : 0;

  const columns: DataColumn<Aggregation>[] = [
    {
      key: "name",
      header: "Aggregation pool",
      primary: true,
      render: (row) => (
        <div>
          <p className="text-[13px] font-semibold">{row.name}</p>
          <p className="text-[11px] text-muted">
            {row.id} · {crops[row.crop].label} · {row.variety}
          </p>
        </div>
      ),
      sortValue: (row) => row.name,
    },
    {
      key: "aggregatedQuintal",
      header: "Progress",
      render: (row) => {
        const pct = Math.min(
          100,
          Math.round((row.aggregatedQuintal / Math.max(1, row.targetQuintal)) * 100),
        );
        return (
          <div className="min-w-[110px]">
            <p className="tnum text-[12px] font-semibold">
              {formatQty(row.aggregatedQuintal)}{" "}
              <span className="font-normal text-muted">/ {formatQty(row.targetQuintal)}</span>
            </p>
            <div className="mt-1">
              <Progress value={pct} tone={pct >= 100 ? "brand" : "accent"} />
            </div>
          </div>
        );
      },
      sortValue: (row) => row.aggregatedQuintal,
    },
    {
      key: "contributors",
      header: "Farmers",
      render: (row) => <span className="tnum">{row.contributors.length}</span>,
      sortValue: (row) => row.contributors.length,
    },
    {
      key: "pricePerQuintal",
      header: "Pool price",
      render: (row) => (
        <span className="tnum font-semibold">{formatINR(row.pricePerQuintal)}/qtl</span>
      ),
      sortValue: (row) => row.pricePerQuintal,
    },
    {
      key: "closeDate",
      header: "Closes",
      render: (row) => <span className="tnum text-[12.5px]">{formatDate(row.closeDate)}</span>,
      sortValue: (row) => row.closeDate,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={aggregationTone[row.status]}>{aggregationLabel[row.status]}</Badge>
      ),
      sortValue: (row) => row.status,
    },
  ];

  return (
    <Page
      title="Crop aggregation"
      subtitle="Pool member produce into consolidated lots that buyers can trust and bid on."
      action={
        <Button size="sm" onClick={() => navigate("/fpo/aggregation/new")}>
          <Plus className="h-4 w-4" /> New aggregation plan
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Pools"
          value={String(aggregations.length)}
          hint={`${activePools} active`}
          icon={<Layers className="h-4 w-4" />}
        />
        <StatTile
          label="Aggregated"
          value={formatQty(totalAggregated)}
          hint="Across all pools"
          tone="info"
        />
        <StatTile
          label="Average pool price"
          value={`${formatINR(avgPrice)}/qtl`}
          hint="Realization"
          tone="accent"
        />
        <StatTile
          label="Members contributing"
          value={String(
            new Set(aggregations.flatMap((item) => item.contributors.map((c) => c.memberId))).size,
          )}
          hint="Unique farmers"
          tone="success"
        />
      </div>

      <DataTable
        rows={aggregations}
        columns={columns}
        rowKey={(row) => row.id}
        onRowClick={(row) => navigate(`/fpo/aggregation/${row.id}`)}
        searchText={(row) => `${row.id} ${row.name} ${row.crop} ${row.variety} ${row.status}`}
        searchPlaceholder="Search pool, crop or status"
        filters={[
          {
            key: "status",
            label: "statuses",
            options: (
              ["collecting", "quality_check", "ready", "listed", "sold"] as Aggregation["status"][]
            ).map((status) => ({
              value: status,
              label: aggregationLabel[status],
            })),
            getValue: (row) => row.status,
          },
        ]}
        exportName="fpo-aggregations"
        empty={{
          title: "No aggregation pools yet",
          body: "Create a pool with a crop, target quantity and close date to start aggregating member produce.",
          action: (
            <Button size="sm" onClick={() => navigate("/fpo/aggregation/new")}>
              New aggregation plan
            </Button>
          ),
        }}
      />
    </Page>
  );
}

export function NewAggregationScreen() {
  const navigate = useNavigate();
  const { aggregations, create, makeId, toast } = useStore();

  const fields = useMemo<FormField[]>(
    () => [
      {
        name: "name",
        label: "Pool name",
        required: true,
        span: 2,
        placeholder: "e.g. Rabi Wheat Pool · Chhata",
      },
      { name: "crop", label: "Crop", type: "select", required: true, options: cropOptions },
      { name: "variety", label: "Variety", required: true },
      {
        name: "targetQuintal",
        label: "Target quantity (qtl)",
        type: "number",
        required: true,
        min: 1,
        placeholder: "e.g. 800",
      },
      {
        name: "pricePerQuintal",
        label: "Target price (₹ / qtl)",
        type: "number",
        required: true,
        min: 1,
        placeholder: "e.g. 2440",
      },
      { name: "closeDate", label: "Close aggregation on", type: "date", required: true, span: 2 },
    ],
    [],
  );

  const form = useForm(
    {
      name: "",
      crop: "wheat",
      variety: crops.wheat.variety,
      targetQuintal: "",
      pricePerQuintal: "",
      closeDate: addDays(TODAY, 21),
    },
    fields,
  );

  const change = (name: string, value: string) => {
    if (name === "crop") {
      form.setValue("crop", value);
      form.setValue("variety", crops[value as CropKey].variety);
      return;
    }
    form.setValue(name, value);
  };

  const submit = () => {
    if (!form.validate()) return;
    if (form.values.closeDate <= TODAY) {
      form.setErrors((current) => ({ ...current, closeDate: "Close date must be after today" }));
      return;
    }
    const pool: Aggregation = {
      id: makeId(
        "AGG",
        aggregations.map((item) => item.id),
      ),
      name: form.values.name.trim(),
      crop: form.values.crop as CropKey,
      variety: form.values.variety.trim(),
      targetQuintal: Number(form.values.targetQuintal),
      aggregatedQuintal: 0,
      status: "collecting",
      startDate: TODAY,
      closeDate: form.values.closeDate,
      pricePerQuintal: Number(form.values.pricePerQuintal),
      contributors: [],
    };
    create("aggregations", pool);
    toast(`Aggregation pool ${pool.id} created`);
    navigate(`/fpo/aggregation/${pool.id}`);
  };

  return (
    <Page
      title="New aggregation plan"
      subtitle="Set a crop, target quantity, price expectation and closing date for a new pooling round."
      extraCrumbs={[{ label: "Crop aggregation", to: "/fpo/aggregation" }, { label: "New plan" }]}
    >
      <Card className="p-5">
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <FormFields fields={fields} values={form.values} errors={form.errors} onChange={change} />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="lg">
              Create aggregation pool
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={() => navigate("/fpo/aggregation")}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </Page>
  );
}

export function AggregationDashboardScreen() {
  const loading = useLoading();
  const navigate = useNavigate();
  const { aggregations, members } = useStore();

  const totalAggregated = aggregations.reduce((sum, item) => sum + item.aggregatedQuintal, 0);
  const totalTarget = aggregations.reduce((sum, item) => sum + item.targetQuintal, 0);
  const activePools = aggregations.filter(
    (item) => item.status === "collecting" || item.status === "quality_check",
  ).length;
  const contributingMembers = new Set(
    aggregations.flatMap((item) => item.contributors.map((c) => c.memberId)),
  ).size;
  const poolValue = aggregations.reduce(
    (sum, item) => sum + item.aggregatedQuintal * item.pricePerQuintal,
    0,
  );
  const bestPool = aggregations.reduce(
    (top, item) =>
      !top ||
      item.aggregatedQuintal * item.pricePerQuintal > top.aggregatedQuintal * top.pricePerQuintal
        ? item
        : top,
    aggregations[0],
  );

  return (
    <Page
      title="Aggregation dashboard"
      subtitle="Live view of pooling progress, farmer participation and expected value across all crops."
      action={
        <Button size="sm" variant="outline" onClick={() => navigate("/fpo/aggregation")}>
          All pools
        </Button>
      }
    >
      {loading ? (
        <PageSkeleton tiles={4} rows={4} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile
              label="Aggregated"
              value={formatQty(totalAggregated)}
              hint={`of ${formatQty(totalTarget)} target`}
              icon={<Layers className="h-4 w-4" />}
            />
            <StatTile
              label="Active pools"
              value={String(activePools)}
              hint="Collecting or in QC"
              tone="accent"
            />
            <StatTile
              label="Contributing farmers"
              value={String(contributingMembers)}
              hint={`of ${members.length} members`}
              tone="info"
              icon={<Users className="h-4 w-4" />}
            />
            <StatTile
              label="Expected pool value"
              value={formatINR(poolValue)}
              hint={bestPool ? `Top: ${bestPool.name}` : "No pools"}
              tone="success"
              icon={<CircleDollarSign className="h-4 w-4" />}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
            <Card>
              <p className="text-[13px] font-bold">Aggregation trend (qtl)</p>
              <p className="text-[11.5px] text-muted">Pooled volume over the last six months</p>
              <TrendArea
                data={fpoAggregationTrend}
                gradientId="fpoAggregation"
                formatter={(value) => `${value} qtl`}
              />
            </Card>
            <Card>
              <p className="text-[13px] font-bold">Grade distribution</p>
              <p className="text-[11.5px] text-muted">Share of pooled produce by grade</p>
              <GradeDonut data={gradeDistribution} />
              <ul className="mt-2 flex flex-col gap-1.5">
                {gradeDistribution.map((item, index) => (
                  <li key={item.grade} className="flex items-center justify-between text-[12px]">
                    <span className="text-muted">Grade {item.grade}</span>
                    <span className="tnum font-semibold">
                      {item.value}%
                      <span
                        className="ml-2 inline-block h-2 w-2 rounded-full"
                        style={{
                          background: [
                            "rgb(var(--brand))",
                            "rgb(var(--info))",
                            "rgb(var(--accent))",
                            "rgb(var(--muted))",
                          ][index % 4],
                        }}
                      />
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <Card className="p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-[15px] font-bold">Pool progress</h2>
              <span className="text-[12px] text-muted">{aggregations.length} pools</span>
            </div>
            <div className="flex flex-col gap-4">
              {aggregations.map((pool) => {
                const pct = Math.min(
                  100,
                  Math.round((pool.aggregatedQuintal / Math.max(1, pool.targetQuintal)) * 100),
                );
                return (
                  <button
                    key={pool.id}
                    type="button"
                    onClick={() => navigate(`/fpo/aggregation/${pool.id}`)}
                    className="text-left"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                      <span className="font-semibold">
                        {pool.name}{" "}
                        <span className="font-normal text-muted">· {crops[pool.crop].label}</span>
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="tnum text-muted">
                          {formatQty(pool.aggregatedQuintal)} / {formatQty(pool.targetQuintal)}
                        </span>
                        <Badge tone={aggregationTone[pool.status]}>
                          {aggregationLabel[pool.status]}
                        </Badge>
                      </span>
                    </div>
                    <div className="mt-1.5">
                      <Progress value={pct} tone={pct >= 100 ? "brand" : "accent"} />
                    </div>
                    <p className="tnum mt-1 text-[11px] text-muted">
                      {pool.contributors.length} farmers · target price{" "}
                      {formatINR(pool.pricePerQuintal)}/qtl · closes {formatDate(pool.closeDate)}
                    </p>
                  </button>
                );
              })}
            </div>
          </Card>
        </>
      )}
    </Page>
  );
}

export function AggregationDetailsScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { aggregations, members, update, addConsolidatedLot, toast } = useStore();
  const aggregation = aggregations.find((item) => item.id === id);
  const [addOpen, setAddOpen] = useState(false);
  const [memberId, setMemberId] = useState("");
  const [qty, setQty] = useState("");
  const [grade, setGrade] = useState<Grade>("A");
  const [error, setError] = useState("");

  if (!aggregation) {
    return (
      <Page
        title="Aggregation not found"
        extraCrumbs={[{ label: "Crop aggregation", to: "/fpo/aggregation" }]}
      >
        <EmptyState
          icon={<Layers className="h-5 w-5" />}
          title="We couldn't find that aggregation pool"
          body="The pool may have been removed."
          action={
            <Button size="sm" onClick={() => navigate("/fpo/aggregation")}>
              Back to aggregation
            </Button>
          }
        />
      </Page>
    );
  }

  const pct = Math.min(
    100,
    Math.round((aggregation.aggregatedQuintal / Math.max(1, aggregation.targetQuintal)) * 100),
  );
  const poolValue = aggregation.aggregatedQuintal * aggregation.pricePerQuintal;

  const addContributor = () => {
    setError("");
    if (!memberId) {
      setError("Select a member");
      return;
    }
    const contributorMember = members.find((member) => member.id === memberId);
    if (!contributorMember) {
      setError("Select a valid member");
      return;
    }
    const qtyValue = Number(qty);
    if (!Number.isFinite(qtyValue) || qtyValue <= 0) {
      setError("Enter contribution above 0 qtl");
      return;
    }
    const nextAggregated = aggregation.aggregatedQuintal + qtyValue;
    if (nextAggregated > aggregation.targetQuintal) {
      setError(
        `Only ${formatQty(aggregation.targetQuintal - aggregation.aggregatedQuintal)} remaining to reach the target`,
      );
      return;
    }
    update("aggregations", aggregation.id, {
      contributors: [
        ...aggregation.contributors,
        {
          memberId: contributorMember.id,
          memberName: contributorMember.name,
          qtyQuintal: qtyValue,
          grade,
        },
      ],
      aggregatedQuintal: nextAggregated,
    });
    toast(`${contributorMember.name} added · ${formatQty(qtyValue)} pooled`);
    setAddOpen(false);
    setMemberId("");
    setQty("");
  };

  const advance = () => {
    if (aggregation.status === "collecting") {
      update("aggregations", aggregation.id, { status: "quality_check" });
      toast("Pool sent for quality check");
      return;
    }
    if (aggregation.status === "quality_check") {
      update("aggregations", aggregation.id, { status: "ready" });
      toast("Quality passed · pool ready to list");
      return;
    }
    if (aggregation.status === "ready") {
      if (aggregation.aggregatedQuintal <= 0) {
        toast("Add member contributions before listing the pool", "warning");
        return;
      }
      const topGrade = aggregation.contributors.reduce<Grade>((best, contributor) => {
        const rank: Record<Grade, number> = { "A+": 4, A: 3, B: 2, C: 1 };
        return rank[contributor.grade] > rank[best] ? contributor.grade : best;
      }, "A");
      const lot = addConsolidatedLot({
        crop: aggregation.crop,
        variety: aggregation.variety,
        qtyQuintal: aggregation.aggregatedQuintal,
        farmers: aggregation.contributors.length,
        grade: topGrade,
        pricePerQuintal: aggregation.pricePerQuintal,
      });
      update("aggregations", aggregation.id, { status: "listed", lotId: lot.id });
      toast(`Consolidated lot ${lot.id} listed on the marketplace`);
      return;
    }
    if (aggregation.status === "listed") {
      update("aggregations", aggregation.id, { status: "sold" });
      toast("Pool marked as sold");
    }
  };

  const advanceLabel: Record<Aggregation["status"], string | null> = {
    collecting: "Send for quality check",
    quality_check: "Mark quality passed",
    ready: "Create consolidated lot & list",
    listed: "Mark as sold",
    sold: null,
  };

  const columns: DataColumn<Aggregation["contributors"][number]>[] = [
    {
      key: "memberName",
      header: "Farmer",
      primary: true,
      render: (row) => (
        <div>
          <p className="text-[13px] font-semibold">{row.memberName}</p>
          <p className="text-[11px] text-muted">Member {row.memberId}</p>
        </div>
      ),
      sortValue: (row) => row.memberName,
    },
    {
      key: "qtyQuintal",
      header: "Quantity",
      render: (row) => <span className="tnum font-semibold">{formatQty(row.qtyQuintal)}</span>,
      sortValue: (row) => row.qtyQuintal,
    },
    {
      key: "grade",
      header: "Grade",
      render: (row) => <Badge tone={gradeTone[row.grade]}>Grade {row.grade}</Badge>,
      sortValue: (row) => row.grade,
    },
    {
      key: "value",
      header: "Value at pool price",
      render: (row) => (
        <span className="tnum">{formatINR(row.qtyQuintal * aggregation.pricePerQuintal)}</span>
      ),
      sortValue: (row) => row.qtyQuintal * aggregation.pricePerQuintal,
    },
  ];

  return (
    <Page
      title={aggregation.name}
      subtitle={`${crops[aggregation.crop].label} · ${aggregation.variety} · pool ${aggregation.id}`}
      extraCrumbs={[
        { label: "Crop aggregation", to: "/fpo/aggregation" },
        { label: aggregation.id },
      ]}
      action={
        <Badge tone={aggregationTone[aggregation.status]}>
          {aggregationLabel[aggregation.status]}
        </Badge>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Aggregated"
          value={formatQty(aggregation.aggregatedQuintal)}
          hint={`Target ${formatQty(aggregation.targetQuintal)}`}
          icon={<Layers className="h-4 w-4" />}
        />
        <StatTile
          label="Completion"
          value={`${pct}%`}
          hint={`${aggregation.contributors.length} farmers pooled`}
          tone="accent"
        />
        <StatTile
          label="Pool price"
          value={`${formatINR(aggregation.pricePerQuintal)}/qtl`}
          hint="Expected realization"
          tone="info"
        />
        <StatTile
          label="Pool value"
          value={formatINR(poolValue)}
          hint="At pool price"
          tone="success"
          icon={<CircleDollarSign className="h-4 w-4" />}
        />
      </div>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[13px] font-bold">Pooling progress</p>
            <p className="tnum text-[11.5px] text-muted">
              {formatQty(aggregation.aggregatedQuintal)} of {formatQty(aggregation.targetQuintal)} ·
              closes {formatDate(aggregation.closeDate)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={aggregation.status !== "collecting"}
              onClick={() => {
                setAddOpen(true);
                setError("");
              }}
            >
              <Plus className="h-4 w-4" /> Add contribution
            </Button>
            {advanceLabel[aggregation.status] ? (
              <Button size="sm" onClick={advance}>
                {aggregation.status === "ready" ? <CheckCircle2 className="h-4 w-4" /> : null}
                {advanceLabel[aggregation.status]}
              </Button>
            ) : null}
          </div>
        </div>
        <div className="mt-4">
          <Progress value={pct} tone={pct >= 100 ? "brand" : "accent"} />
        </div>
        <div className="mt-4 grid gap-4 border-t border-line/60 pt-4 sm:grid-cols-2">
          <InfoGrid
            items={[
              { label: "Crop", value: `${crops[aggregation.crop].label} · ${aggregation.variety}` },
              { label: "Price", value: `${formatINR(aggregation.pricePerQuintal)} / qtl` },
              { label: "Started", value: formatDate(aggregation.startDate) },
              { label: "Closes", value: formatDate(aggregation.closeDate) },
            ]}
          />
          <div className="flex flex-wrap items-center gap-2">
            {aggregation.lotId ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => navigate(`/fpo/lots/${aggregation.lotId}`)}
              >
                Consolidated lot {aggregation.lotId}
              </Button>
            ) : (
              <p className="text-[12px] leading-relaxed text-muted">
                Create the consolidated lot once quality is passed — it becomes visible to verified
                buyers with full farmer provenance.
              </p>
            )}
          </div>
        </div>
      </Card>

      <div>
        <h2 className="mb-3 font-display text-[15px] font-bold">Member contributions</h2>
        <DataTable
          rows={aggregation.contributors}
          columns={columns}
          rowKey={(row) => row.memberId}
          pageSize={6}
          exportName={`${aggregation.id}-contributors`}
          empty={{
            title: "No contributions yet",
            body: "Add member farmers with their quantity and grade to build this pool.",
            action:
              aggregation.status === "collecting" ? (
                <Button size="sm" onClick={() => setAddOpen(true)}>
                  Add contribution
                </Button>
              ) : undefined,
          }}
        />
      </div>

      <Sheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add member contribution"
        subtitle={`${aggregation.name} · ${formatQty(aggregation.targetQuintal - aggregation.aggregatedQuintal)} still needed`}
      >
        <div className="flex flex-col gap-3.5">
          <Field label="Member" error={error}>
            <SelectInput
              value={memberId}
              onChange={(event) => {
                setMemberId(event.target.value);
                setError("");
              }}
            >
              <option value="">Select member</option>
              {members
                .filter((member) => member.active)
                .map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} · {member.village} · {crops[member.primaryCrop].label}
                  </option>
                ))}
            </SelectInput>
          </Field>
          <div className="grid grid-cols-2 gap-3.5">
            <Field label="Quantity (qtl)">
              <TextInput
                inputMode="decimal"
                value={qty}
                onChange={(event) => {
                  setQty(event.target.value);
                  setError("");
                }}
                placeholder="e.g. 80"
              />
            </Field>
            <Field label="Grade">
              <SelectInput
                value={grade}
                onChange={(event) => setGrade(event.target.value as Grade)}
              >
                {gradeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </SelectInput>
            </Field>
          </div>
          <Button full size="lg" onClick={addContributor}>
            Add to pool
          </Button>
        </div>
      </Sheet>
    </Page>
  );
}

/* ------------------------------ Quality management ----------------------------- */

export function QualityManagementScreen() {
  const navigate = useNavigate();
  const { qualityChecks, aggregations, create, update, makeId, toast } = useStore();
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [crop, setCrop] = useState<CropKey>("wheat");
  const [variant, setVariant] = useState(crops.wheat.variety);
  const [source, setSource] = useState("");
  const [inspector, setInspector] = useState("");
  const [error, setError] = useState("");

  const selected = qualityChecks.find((item) => item.id === selectedId) ?? null;

  const statusMeta: Record<
    QualityCheck["status"],
    { label: string; tone: "success" | "warning" | "danger" }
  > = {
    passed: { label: "Passed", tone: "success" },
    pending: { label: "Pending", tone: "warning" },
    rejected: { label: "Rejected", tone: "danger" },
  };

  const schedule = () => {
    setError("");
    if (!source) {
      setError("Choose the aggregation pool to sample");
      return;
    }
    if (!inspector.trim()) {
      setError("Enter the inspector's name");
      return;
    }
    const check: QualityCheck = {
      id: makeId(
        "QC",
        qualityChecks.map((item) => item.id),
      ),
      crop,
      variety: variant.trim() || crops[crop].variety,
      source,
      grade: "A",
      moisturePct: 11.5,
      foreignMatterPct: 1.2,
      status: "pending",
      inspector: inspector.trim(),
      date: TODAY,
      notes: "Scheduled for lab verification.",
    };
    create("qualityChecks", check);
    toast(`Quality check ${check.id} scheduled`);
    setOpen(false);
    setSource("");
    setInspector("");
  };

  const columns: DataColumn<QualityCheck>[] = [
    {
      key: "crop",
      header: "Quality check",
      primary: true,
      render: (row) => (
        <div>
          <p className="text-[13px] font-semibold">
            {crops[row.crop].label} · {row.variety}
          </p>
          <p className="text-[11px] text-muted">
            {row.id} · {row.source}
          </p>
        </div>
      ),
      sortValue: (row) => crops[row.crop].label,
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
      key: "inspector",
      header: "Inspector",
      render: (row) => <span className="text-[12.5px]">{row.inspector}</span>,
      sortValue: (row) => row.inspector,
    },
    {
      key: "date",
      header: "Date",
      render: (row) => <span className="tnum text-[12.5px]">{formatDate(row.date)}</span>,
      sortValue: (row) => row.date,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={statusMeta[row.status].tone}>{statusMeta[row.status].label}</Badge>
      ),
      sortValue: (row) => row.status,
    },
  ];

  return (
    <Page
      title="Quality management"
      subtitle="Sample aggregation pools, track lab results and approve lots before they are listed."
      action={
        <Button size="sm" onClick={() => setOpen(true)}>
          <ScanLine className="h-4 w-4" /> Schedule quality check
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Checks"
          value={String(qualityChecks.length)}
          hint="Across pools & lots"
          icon={<ScanLine className="h-4 w-4" />}
        />
        <StatTile
          label="Passed"
          value={String(qualityChecks.filter((item) => item.status === "passed").length)}
          hint="Cleared for listing"
          tone="success"
        />
        <StatTile
          label="Pending"
          value={String(qualityChecks.filter((item) => item.status === "pending").length)}
          hint="Awaiting results"
          tone="accent"
        />
        <StatTile
          label="Rejected"
          value={String(qualityChecks.filter((item) => item.status === "rejected").length)}
          hint="Returned for sorting"
          tone="info"
        />
      </div>

      <DataTable
        rows={qualityChecks}
        columns={columns}
        rowKey={(row) => row.id}
        onRowClick={(row) => setSelectedId(row.id)}
        searchText={(row) =>
          `${row.id} ${crops[row.crop].label} ${row.variety} ${row.source} ${row.inspector} ${row.status}`
        }
        searchPlaceholder="Search crop, source or inspector"
        filters={[
          {
            key: "status",
            label: "statuses",
            options: [
              { value: "passed", label: "Passed" },
              { value: "pending", label: "Pending" },
              { value: "rejected", label: "Rejected" },
            ],
            getValue: (row) => row.status,
          },
        ]}
        exportName="fpo-quality-checks"
        empty={{
          title: "No quality checks yet",
          body: "Schedule a check for an aggregation pool to start quality tracking.",
          action: (
            <Button size="sm" onClick={() => setOpen(true)}>
              Schedule quality check
            </Button>
          ),
        }}
      />

      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <p className="text-[12.5px] text-muted">
          Need a lot-level grade report? Open any consolidated lot&apos;s passport from Lots.
        </p>
        <Button size="sm" variant="outline" onClick={() => navigate("/fpo/lots")}>
          Go to consolidated lots
        </Button>
      </Card>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Schedule quality check"
        subtitle="Pick a pool or lot and assign an inspector. Results can be updated from the check details."
      >
        <div className="flex flex-col gap-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Crop">
              <SelectInput
                value={crop}
                onChange={(event) => {
                  const next = event.target.value as CropKey;
                  setCrop(next);
                  setVariant(crops[next].variety);
                }}
              >
                {cropKeys.map((key) => (
                  <option key={key} value={key}>
                    {crops[key].label}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Variety">
              <TextInput value={variant} onChange={(event) => setVariant(event.target.value)} />
            </Field>
          </div>
          <Field label="Aggregation pool / lot" error={error}>
            <SelectInput value={source} onChange={(event) => setSource(event.target.value)}>
              <option value="">Select pool</option>
              {aggregations.map((item) => (
                <option key={item.id} value={`${item.id} · ${item.name}`}>
                  {item.name} · {crops[item.crop].label}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Inspector">
            <TextInput
              value={inspector}
              onChange={(event) => setInspector(event.target.value)}
              placeholder="e.g. Dr. N. Rao"
            />
          </Field>
          <Button full size="lg" onClick={schedule}>
            <CalendarRange className="h-4 w-4" /> Schedule check
          </Button>
        </div>
      </Sheet>

      <Sheet
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `Quality check ${selected.id}` : "Quality check"}
        subtitle={
          selected
            ? `${crops[selected.crop].label} · ${selected.variety} · ${selected.source}`
            : undefined
        }
      >
        {selected ? (
          <div className="flex flex-col gap-4">
            <InfoGrid
              items={[
                {
                  label: "Grade",
                  value: <Badge tone={gradeTone[selected.grade]}>Grade {selected.grade}</Badge>,
                },
                { label: "Moisture", value: `${selected.moisturePct}%` },
                { label: "Foreign matter", value: `${selected.foreignMatterPct}%` },
                { label: "Inspector", value: selected.inspector },
                { label: "Date", value: formatDate(selected.date) },
                { label: "Status", value: statusMeta[selected.status].label },
              ]}
            />
            {selected.notes ? (
              <p className="rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] leading-relaxed text-muted">
                {selected.notes}
              </p>
            ) : null}
            {selected.status === "pending" ? (
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={() => {
                    update("qualityChecks", selected.id, { status: "passed" });
                    toast("Quality check marked as passed");
                  }}
                >
                  <CheckCircle2 className="h-4 w-4" /> Mark passed
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    update("qualityChecks", selected.id, { status: "rejected" });
                    toast("Quality check rejected", "info");
                  }}
                >
                  Reject lot
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </Sheet>
    </Page>
  );
}

/* ------------------------------ Consolidated lot details ------------------------ */

export function ConsolidatedLotDetailsScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { fpoLots, aggregations, bids, setConsolidatedLotStatus, toast } = useStore();
  const lot = fpoLots.find((item) => item.id === id);

  if (!lot) {
    return (
      <Page title="Lot not found" extraCrumbs={[{ label: "Consolidated lots", to: "/fpo/lots" }]}>
        <EmptyState
          icon={<Layers className="h-5 w-5" />}
          title="We couldn't find that consolidated lot"
          body="The lot may have been sold or removed."
          action={
            <Button size="sm" onClick={() => navigate("/fpo/lots")}>
              Back to lots
            </Button>
          }
        />
      </Page>
    );
  }

  const aggregation = aggregations.find(
    (item) => item.lotId === lot.id || (item.crop === lot.crop && item.status === "listed"),
  );
  const relatedBids = bids
    .filter((bid) => bid.lotId === lot.id || bid.crop === lot.crop)
    .slice(0, 4);
  const value = lot.qtyQuintal * lot.pricePerQuintal;

  return (
    <Page
      title={`${crops[lot.crop].label} · ${lot.variety}`}
      subtitle={`Consolidated lot ${lot.id} · ${formatQty(lot.qtyQuintal)} from ${lot.farmers} farmers`}
      extraCrumbs={[{ label: "Consolidated lots", to: "/fpo/lots" }, { label: lot.id }]}
      action={
        <>
          <Badge tone={lotTone[lot.status]}>
            {lot.status === "in_storage" ? "In storage" : lot.status}
          </Badge>
          <Button size="sm" onClick={() => navigate(`/fpo/lots/${lot.id}/passport`)}>
            Lot passport
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Quantity"
          value={formatQty(lot.qtyQuintal)}
          hint={`${lot.farmers} member farmers`}
        />
        <StatTile label="Grade" value={`Grade ${lot.grade}`} hint="Pooled quality" tone="accent" />
        <StatTile
          label="Price"
          value={`${formatINR(lot.pricePerQuintal)}/qtl`}
          hint="Asking price"
          tone="info"
        />
        <StatTile
          label="Lot value"
          value={formatINR(value)}
          hint="At asking price"
          tone="success"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="flex flex-col gap-4">
          <DetailSection title="Lot details">
            <InfoGrid
              items={[
                { label: "Lot ID", value: lot.id },
                { label: "Crop", value: crops[lot.crop].label },
                { label: "Variety", value: lot.variety },
                { label: "Quantity", value: formatQty(lot.qtyQuintal) },
                { label: "Grade", value: `Grade ${lot.grade}` },
                { label: "Farmers pooled", value: String(lot.farmers) },
                { label: "Price", value: `${formatINR(lot.pricePerQuintal)} / qtl` },
                { label: "Status", value: lot.status === "in_storage" ? "In storage" : lot.status },
              ]}
            />
            <div className="mt-4 flex flex-wrap gap-2 border-t border-line/60 pt-4">
              {lot.status === "in_storage" ? (
                <Button
                  onClick={() => {
                    setConsolidatedLotStatus(lot.id, "listed");
                    toast(`${lot.id} listed on the marketplace`);
                  }}
                >
                  List on marketplace
                </Button>
              ) : null}
              {lot.status === "listed" || lot.status === "ready" ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setConsolidatedLotStatus(lot.id, "sold");
                    toast(`${lot.id} marked as sold`);
                  }}
                >
                  Mark as sold
                </Button>
              ) : null}
              {lot.status === "sold" ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setConsolidatedLotStatus(lot.id, "listed");
                    toast(`${lot.id} re-listed`, "info");
                  }}
                >
                  Re-list lot
                </Button>
              ) : null}
              <Button variant="outline" onClick={() => navigate("/fpo/lots")}>
                All lots
              </Button>
            </div>
          </DetailSection>

          {aggregation ? (
            <DetailSection
              title="Pool provenance"
              action={
                <button
                  type="button"
                  onClick={() => navigate(`/fpo/aggregation/${aggregation.id}`)}
                  className="text-[12px] font-semibold text-brand dark:text-mintStrong"
                >
                  Open aggregation
                </button>
              }
            >
              <p className="text-[12.5px] text-muted">
                Pooled from <span className="font-semibold text-ink">{aggregation.name}</span> with{" "}
                {aggregation.contributors.length} member contributions.
              </p>
              <div className="mt-3 flex flex-col gap-2">
                {aggregation.contributors.map((contributor) => (
                  <div
                    key={contributor.memberId}
                    className="flex items-center justify-between gap-2 rounded-2xl bg-surface2/70 px-3.5 py-2.5"
                  >
                    <span className="text-[12.5px] font-semibold">{contributor.memberName}</span>
                    <span className="tnum text-[12px] text-muted">
                      {formatQty(contributor.qtyQuintal)} · Grade {contributor.grade}
                    </span>
                  </div>
                ))}
              </div>
            </DetailSection>
          ) : null}
        </div>

        <DetailSection
          title="Buyer interest"
          action={
            <button
              type="button"
              onClick={() => navigate("/fpo/bids")}
              className="text-[12px] font-semibold text-brand dark:text-mintStrong"
            >
              All bids
            </button>
          }
        >
          {relatedBids.length === 0 ? (
            <p className="rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] text-muted">
              No bids on this produce yet. Listing the lot makes it visible to verified buyers.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {relatedBids.map((bid) => (
                <button
                  key={bid.id}
                  type="button"
                  onClick={() => navigate(`/fpo/bids/${bid.id}`)}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-line/70 p-3 text-left transition hover:bg-surface2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-semibold">{bid.buyerOrg}</p>
                    <p className="tnum text-[11px] text-muted">
                      {bid.id} · {formatQty(bid.qtyQuintal)} · {bid.time}
                    </p>
                  </div>
                  <span className="tnum shrink-0 text-[13px] font-bold">
                    {formatINR(bid.pricePerQuintal)}/qtl
                  </span>
                </button>
              ))}
            </div>
          )}
        </DetailSection>
      </div>
    </Page>
  );
}

/* -------------------------------- Revenue overview ------------------------------ */

const fpoSalesSeries = [
  { month: "Oct", value: 640000 },
  { month: "Nov", value: 890000 },
  { month: "Dec", value: 760000 },
  { month: "Jan", value: 1120000 },
  { month: "Feb", value: 990000 },
  { month: "Mar", value: 1340000 },
];

export function FpoRevenueScreen() {
  const navigate = useNavigate();
  const { payments, aggregations, fpoProfile } = useStore();
  const fpoPayments = payments.filter((payment) => payment.role === "fpo");

  const grossSales = fpoPayments
    .filter((payment) => payment.direction === "incoming" && payment.status === "paid")
    .reduce((sum, payment) => sum + payment.amount, 0);
  const receivable = fpoPayments
    .filter(
      (payment) =>
        payment.direction === "incoming" &&
        (payment.status === "pending" || payment.status === "processing"),
    )
    .reduce((sum, payment) => sum + payment.amount, 0);
  const memberPayouts = fpoPayments
    .filter((payment) => payment.direction === "outgoing" && payment.status === "paid")
    .reduce((sum, payment) => sum + payment.amount, 0);
  const netPooled = grossSales - memberPayouts;

  const poolRevenues = aggregations
    .map((pool) => ({
      id: pool.id,
      name: pool.name,
      crop: pool.crop,
      value: pool.aggregatedQuintal * pool.pricePerQuintal,
      qty: pool.aggregatedQuintal,
      status: pool.status,
    }))
    .sort((a, b) => b.value - a.value);

  return (
    <Page
      title="Revenue overview"
      subtitle="Gross sales realized through the FPO, member payouts and pool-wise value."
      action={
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            downloadCsv(
              "fpo-revenue-pools",
              poolRevenues.map((pool) => ({
                Pool: pool.name,
                Crop: crops[pool.crop].label,
                "Aggregated (qtl)": pool.qty,
                "Pool value": pool.value,
                Status: pool.status,
              })),
            )
          }
        >
          Export CSV
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Gross sales"
          value={formatINR(grossSales)}
          hint="Paid buyer settlements"
          tone="success"
          icon={<CircleDollarSign className="h-4 w-4" />}
        />
        <StatTile
          label="Receivables"
          value={formatINR(receivable)}
          hint="Pending settlement"
          tone="accent"
        />
        <StatTile
          label="Member payouts"
          value={formatINR(memberPayouts)}
          hint="Paid to members"
          tone="info"
        />
        <StatTile label="Net retained" value={formatINR(netPooled)} hint="After member payouts" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                Monthly sales value
              </p>
              <p className="tnum mt-1 text-[20px] font-bold leading-none">
                {formatINR(fpoSalesSeries.reduce((sum, point) => sum + point.value, 0))}
              </p>
            </div>
            <span className="text-[11.5px] font-medium text-muted">Last 6 months</span>
          </div>
          <TrendArea
            data={fpoSalesSeries}
            gradientId="fpoRevenue"
            formatter={(value) => formatINR(value)}
          />
        </Card>
        <Card>
          <p className="text-[13px] font-bold">Pool-wise realization</p>
          <p className="text-[11.5px] text-muted">
            Expected value of pooled produce at pool prices
          </p>
          <TrendBars
            data={poolRevenues
              .slice(0, 5)
              .map((pool) => ({ month: crops[pool.crop].label.slice(0, 5), value: pool.value }))}
            formatter={(value) => formatINR(value)}
          />
        </Card>
      </div>

      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-[15px] font-bold">Pool revenue breakdown</h2>
            <p className="text-[12px] text-muted">For {fpoProfile.name}</p>
          </div>
          <Button size="sm" variant="outline" onClick={() => navigate("/fpo/analytics")}>
            Reports &amp; analytics
          </Button>
        </div>
        <div className="flex flex-col gap-3">
          {poolRevenues.map((pool) => {
            const max = Math.max(...poolRevenues.map((item) => item.value), 1);
            const pct = Math.round((pool.value / max) * 100);
            return (
              <button
                key={pool.id}
                type="button"
                onClick={() => navigate(`/fpo/aggregation/${pool.id}`)}
                className="text-left"
              >
                <div className="flex items-center justify-between gap-2 text-[12.5px]">
                  <span className="truncate font-semibold">{pool.name}</span>
                  <span className="tnum font-bold">{formatINR(pool.value)}</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-mint">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
                </div>
                <p className="tnum mt-1 text-[11px] text-muted">
                  {formatQty(pool.qty)} aggregated · {crops[pool.crop].label} ·{" "}
                  {aggregationLabel[pool.status]}
                </p>
              </button>
            );
          })}
        </div>
      </Card>
    </Page>
  );
}
