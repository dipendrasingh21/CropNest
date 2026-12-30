import { MapPin, Pencil, Plus, Sprout, Tractor, Wheat } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Badge, Button, Card, EmptyState, Sheet, StatTile } from "../../components/ui";
import { cropKeys, crops, TODAY } from "../../data/mock";
import { addDays, formatDate, formatQty, gradeTone } from "../../lib/format";
import { useStore } from "../../store/store";
import type {
  CropKey,
  CropRecord,
  CropStage,
  Farm,
  HarvestRecord,
  Irrigation,
  Season,
} from "../../types";
import { DataTable, type DataColumn } from "../shared/DataTable";
import { DetailSection, InfoGrid } from "../shared/Detail";
import { FormFields, useForm, type FormField } from "../shared/Form";
import { Page } from "../shared/Page";
import { previewGrade } from "./FarmerLots";

const districts = ["Mathura, UP", "Agra, UP", "Vrindavan, UP", "Govardhan, UP", "Other district"];
const soils = ["Loam", "Sandy loam", "Clay loam", "Black soil", "Red soil"];
const irrigations: Irrigation[] = ["Canal", "Borewell", "Drip", "Rainfed"];
const seasons: Season[] = ["Rabi", "Kharif", "Zaid"];
const stages: CropStage[] = ["Sown", "Growing", "Flowering", "Ready"];
const methods: HarvestRecord["method"][] = ["Manual", "Combine"];
const dispositions: HarvestRecord["disposition"][] = ["At farm", "In storage", "Listed", "Sold"];
const cropOptions = cropKeys.map((key) => ({ value: key, label: crops[key].label }));

const stageTone: Record<CropStage, "neutral" | "info" | "accent" | "success"> = {
  Sown: "neutral",
  Growing: "info",
  Flowering: "accent",
  Ready: "success",
};

/* -------------------------------- Farm management ------------------------------- */

export function FarmManagement() {
  const navigate = useNavigate();
  const { farms, cropRecords } = useStore();

  const totalAcres = farms.reduce((sum, farm) => sum + farm.areaAcres, 0);
  const activeCycles = cropRecords.filter((cycle) => cycle.status === "active").length;
  const villages = new Set(farms.map((farm) => farm.village)).size;

  const columns: DataColumn<Farm>[] = [
    {
      key: "name",
      header: "Farm",
      primary: true,
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-mint text-brand dark:text-mintStrong">
            <Tractor className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold">{row.name}</p>
            <p className="text-[11px] text-muted">Khasra {row.khasraNo}</p>
          </div>
        </div>
      ),
      sortValue: (row) => row.name,
    },
    {
      key: "village",
      header: "Location",
      render: (row) => (
        <span className="text-[12.5px]">
          {row.village}, {row.district}
        </span>
      ),
      sortValue: (row) => row.village,
    },
    {
      key: "areaAcres",
      header: "Area",
      render: (row) => <span className="tnum font-semibold">{row.areaAcres} acres</span>,
      sortValue: (row) => row.areaAcres,
    },
    {
      key: "irrigation",
      header: "Irrigation",
      render: (row) => <Badge tone="neutral">{row.irrigation}</Badge>,
      sortValue: (row) => row.irrigation,
    },
    {
      key: "crops",
      header: "Crops",
      render: (row) => (
        <span className="text-[12.5px]">
          {row.crops.map((crop) => crops[crop].label).join(", ") || "—"}
        </span>
      ),
      sortValue: (row) => row.crops.join(","),
    },
    {
      key: "soilType",
      header: "Soil",
      render: (row) => <span className="text-[12.5px] text-muted">{row.soilType}</span>,
      sortValue: (row) => row.soilType,
    },
  ];

  return (
    <Page
      title="Farm management"
      subtitle="Keep your plots, soil types, irrigation sources and crop plans in one place."
      action={
        <Button size="sm" onClick={() => navigate("/farmer/farms/new")}>
          <Plus className="h-4 w-4" /> Add farm
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Farms"
          value={String(farms.length)}
          hint="Registered plots"
          icon={<Tractor className="h-4 w-4" />}
        />
        <StatTile
          label="Total area"
          value={`${totalAcres.toFixed(1)} ac`}
          hint="Across all farms"
          tone="info"
        />
        <StatTile
          label="Active crop cycles"
          value={String(activeCycles)}
          hint="Sown or growing"
          tone="accent"
          icon={<Sprout className="h-4 w-4" />}
        />
        <StatTile
          label="Villages"
          value={String(villages)}
          hint="Coverage area"
          tone="success"
          icon={<MapPin className="h-4 w-4" />}
        />
      </div>

      <DataTable
        rows={farms}
        columns={columns}
        rowKey={(row) => row.id}
        onRowClick={(row) => navigate(`/farmer/farms/${row.id}`)}
        searchText={(row) => `${row.name} ${row.village} ${row.khasraNo} ${row.soilType}`}
        searchPlaceholder="Search farm, village or khasra"
        filters={[
          {
            key: "irrigation",
            label: "irrigation",
            options: irrigations.map((item) => ({ value: item, label: item })),
            getValue: (row) => row.irrigation,
          },
        ]}
        exportName="farmer-farms"
        empty={{
          title: "No farms added yet",
          body: "Add your first farm with area, soil type and irrigation source to plan crops and harvests.",
          action: (
            <Button size="sm" onClick={() => navigate("/farmer/farms/new")}>
              <Plus className="h-4 w-4" /> Add farm
            </Button>
          ),
        }}
      />
    </Page>
  );
}

/* ---------------------------------- Farm form --------------------------------- */

export function FarmFormScreen({ mode }: { mode: "create" | "edit" }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { farms, create, update, makeId, profile, toast } = useStore();
  const existing = mode === "edit" ? farms.find((farm) => farm.id === id) : undefined;

  const fields = useMemo<FormField[]>(
    () => [
      {
        name: "name",
        label: "Farm name",
        required: true,
        span: 2,
        placeholder: "e.g. Yadav Farm · Chhata",
      },
      {
        name: "khasraNo",
        label: "Khasra / survey number",
        required: true,
        placeholder: "e.g. 212/4",
      },
      { name: "village", label: "Village", required: true, placeholder: "e.g. Chhata" },
      {
        name: "district",
        label: "District",
        type: "select",
        required: true,
        options: districts.map((item) => ({ value: item, label: item })),
      },
      {
        name: "areaAcres",
        label: "Area (acres)",
        type: "number",
        required: true,
        min: 0.1,
        step: "0.1",
        placeholder: "e.g. 6.5",
      },
      {
        name: "soilType",
        label: "Soil type",
        type: "select",
        required: true,
        options: soils.map((item) => ({ value: item, label: item })),
      },
      {
        name: "irrigation",
        label: "Irrigation source",
        type: "select",
        required: true,
        options: irrigations.map((item) => ({ value: item, label: item })),
      },
      {
        name: "primaryCrop",
        label: "Primary crop",
        type: "select",
        required: true,
        options: cropOptions,
      },
    ],
    [],
  );

  const form = useForm(
    {
      name: existing?.name ?? "",
      khasraNo: existing?.khasraNo ?? "",
      village: existing?.village ?? "",
      district: existing?.district ?? "Mathura, UP",
      areaAcres: existing ? String(existing.areaAcres) : "",
      soilType: existing?.soilType ?? "Loam",
      irrigation: existing?.irrigation ?? "Canal",
      primaryCrop: existing?.crops[0] ?? "wheat",
    },
    fields,
  );

  if (mode === "edit" && !existing) {
    return (
      <Page
        title="Farm not found"
        extraCrumbs={[{ label: "Farm management", to: "/farmer/farms" }]}
      >
        <EmptyState
          icon={<Tractor className="h-5 w-5" />}
          title="We couldn't find that farm"
          body="The farm may have been removed."
          action={
            <Button size="sm" onClick={() => navigate("/farmer/farms")}>
              Back to farms
            </Button>
          }
        />
      </Page>
    );
  }

  const submit = () => {
    if (!form.validate()) return;
    const payload = {
      name: form.values.name.trim(),
      khasraNo: form.values.khasraNo.trim(),
      village: form.values.village.trim(),
      district: form.values.district,
      areaAcres: Number(form.values.areaAcres),
      soilType: form.values.soilType,
      irrigation: form.values.irrigation as Irrigation,
      crops: [form.values.primaryCrop as CropKey],
    };

    if (mode === "edit" && existing) {
      update("farms", existing.id, payload);
      toast(`Farm "${payload.name}" updated`);
      navigate(`/farmer/farms/${existing.id}`);
      return;
    }

    const farm: Farm = {
      ...payload,
      id: makeId(
        "FARM",
        farms.map((item) => item.id),
      ),
      ownerName: profile?.person ?? "Farmer",
      createdAt: TODAY,
    };
    create("farms", farm);
    toast(`Farm "${farm.name}" added`);
    navigate("/farmer/farms");
  };

  return (
    <Page
      title={mode === "edit" ? "Edit farm" : "Add farm"}
      subtitle={
        mode === "edit"
          ? "Update plot details, irrigation source or the primary crop for this farm."
          : "Register a plot with its area, soil type and irrigation source to plan crops and harvests."
      }
      extraCrumbs={[
        { label: "Farm management", to: "/farmer/farms" },
        ...(mode === "edit" && existing
          ? [{ label: existing.name, to: `/farmer/farms/${existing.id}` }]
          : []),
        { label: mode === "edit" ? "Edit" : "Add" },
      ]}
    >
      <Card className="p-5">
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <FormFields
            fields={fields}
            values={form.values}
            errors={form.errors}
            onChange={form.setValue}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="lg">
              {mode === "edit" ? "Save farm changes" : "Add farm"}
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={() =>
                navigate(
                  mode === "edit" && existing ? `/farmer/farms/${existing.id}` : "/farmer/farms",
                )
              }
            >
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </Page>
  );
}

/* --------------------------------- Farm details -------------------------------- */

export function FarmDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { farms, cropRecords, harvestRecords } = useStore();
  const farm = farms.find((item) => item.id === id);

  if (!farm) {
    return (
      <Page
        title="Farm not found"
        extraCrumbs={[{ label: "Farm management", to: "/farmer/farms" }]}
      >
        <EmptyState
          icon={<Tractor className="h-5 w-5" />}
          title="We couldn't find that farm"
          body="The farm may have been removed."
          action={
            <Button size="sm" onClick={() => navigate("/farmer/farms")}>
              Back to farms
            </Button>
          }
        />
      </Page>
    );
  }

  const cycles = cropRecords.filter((cycle) => cycle.farmId === farm.id);
  const harvests = harvestRecords.filter((item) => item.farmId === farm.id);
  const totalHarvested = harvests.reduce((sum, item) => sum + item.qtyQuintal, 0);

  return (
    <Page
      title={farm.name}
      subtitle={`${farm.village}, ${farm.district} · Khasra ${farm.khasraNo}`}
      extraCrumbs={[{ label: "Farm management", to: "/farmer/farms" }, { label: farm.name }]}
      action={
        <Button
          size="sm"
          variant="outline"
          onClick={() => navigate(`/farmer/farms/${farm.id}/edit`)}
        >
          <Pencil className="h-4 w-4" /> Edit farm
        </Button>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <DetailSection title="Farm profile">
          <InfoGrid
            items={[
              {
                label: "Area",
                value: `${farm.areaAcres} acres (${(farm.areaAcres * 0.4047).toFixed(2)} ha)`,
              },
              { label: "Soil type", value: farm.soilType },
              { label: "Irrigation", value: farm.irrigation },
              {
                label: "Primary crops",
                value: farm.crops.map((crop) => crops[crop].label).join(", "),
              },
              { label: "Owner", value: farm.ownerName },
              { label: "Added on", value: formatDate(farm.createdAt) },
            ]}
          />
        </DetailSection>
        <div className="grid grid-cols-2 gap-3">
          <StatTile
            label="Crop cycles"
            value={String(cycles.length)}
            hint="All seasons"
            icon={<Sprout className="h-4 w-4" />}
          />
          <StatTile
            label="Total harvested"
            value={formatQty(totalHarvested)}
            hint={`${harvests.length} harvests`}
            tone="success"
            icon={<Wheat className="h-4 w-4" />}
          />
          <StatTile
            label="Active cycles"
            value={String(cycles.filter((item) => item.status === "active").length)}
            hint="Still in field"
            tone="accent"
          />
          <StatTile
            label="Area under crop"
            value={`${cycles
              .filter((item) => item.status === "active")
              .reduce((sum, item) => sum + item.areaAcres, 0)
              .toFixed(1)} ac`}
            hint="Active cycles"
            tone="info"
          />
        </div>
      </div>

      <DetailSection
        title="Crop cycles on this farm"
        action={
          <Link
            to="/farmer/crops/new"
            className="text-[12px] font-semibold text-brand dark:text-mintStrong"
          >
            Add crop
          </Link>
        }
      >
        {cycles.length === 0 ? (
          <p className="rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] text-muted">
            No crop cycles recorded for this farm yet. Add a crop to start tracking its stage and
            expected harvest.
          </p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {cycles.map((cycle) => (
              <div
                key={cycle.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line/70 p-3.5"
              >
                <div>
                  <p className="text-[13px] font-bold">
                    {crops[cycle.crop].label} · {cycle.variety}
                  </p>
                  <p className="tnum text-[11.5px] text-muted">
                    {cycle.season} · {cycle.areaAcres} acres · sown {formatDate(cycle.sownDate)} ·
                    harvest expected {formatDate(cycle.expectedHarvestDate)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={stageTone[cycle.stage]}>{cycle.stage}</Badge>
                  <Badge tone={cycle.status === "active" ? "brand" : "neutral"}>
                    {cycle.status === "active" ? "Active" : "Harvested"}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </DetailSection>

      <DetailSection
        title="Harvest history"
        action={
          <Link
            to="/farmer/harvests"
            className="text-[12px] font-semibold text-brand dark:text-mintStrong"
          >
            All harvests
          </Link>
        }
      >
        {harvests.length === 0 ? (
          <p className="rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] text-muted">
            Harvests recorded on this farm will be listed here.
          </p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {harvests.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line/70 p-3.5"
              >
                <div>
                  <p className="text-[13px] font-bold">
                    {crops[item.crop].label} · {formatQty(item.qtyQuintal)}
                  </p>
                  <p className="tnum text-[11.5px] text-muted">
                    {formatDate(item.harvestDate)} · {item.method} harvest · {item.moisturePct}%
                    moisture
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={gradeTone[item.grade]}>Grade {item.grade}</Badge>
                  <Badge tone="neutral">{item.disposition}</Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </DetailSection>
    </Page>
  );
}

/* -------------------------------- Crop management ------------------------------- */

export function CropManagement() {
  const navigate = useNavigate();
  const { cropRecords, farms, update, remove, toast } = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = cropRecords.find((item) => item.id === selectedId) ?? null;

  const farmName = (farmId: string) => farms.find((farm) => farm.id === farmId)?.name ?? farmId;

  const active = cropRecords.filter((item) => item.status === "active");
  const totalArea = cropRecords.reduce((sum, item) => sum + item.areaAcres, 0);
  const expected = active.reduce((sum, item) => sum + item.expectedQtyQuintal, 0);

  const columns: DataColumn<CropRecord>[] = [
    {
      key: "crop",
      header: "Crop cycle",
      primary: true,
      render: (row) => (
        <div>
          <p className="text-[13px] font-semibold">
            {crops[row.crop].label} · {row.variety}
          </p>
          <p className="text-[11px] text-muted">
            {row.id} · {row.season} season
          </p>
        </div>
      ),
      sortValue: (row) => crops[row.crop].label,
    },
    {
      key: "farmId",
      header: "Farm",
      render: (row) => <span className="text-[12.5px]">{farmName(row.farmId)}</span>,
      sortValue: (row) => farmName(row.farmId),
    },
    {
      key: "areaAcres",
      header: "Area",
      render: (row) => <span className="tnum">{row.areaAcres} ac</span>,
      sortValue: (row) => row.areaAcres,
    },
    {
      key: "sownDate",
      header: "Sown",
      render: (row) => <span className="tnum text-[12.5px]">{formatDate(row.sownDate)}</span>,
      sortValue: (row) => row.sownDate,
    },
    {
      key: "expectedHarvestDate",
      header: "Expected harvest",
      render: (row) => (
        <span className="tnum text-[12.5px]">{formatDate(row.expectedHarvestDate)}</span>
      ),
      sortValue: (row) => row.expectedHarvestDate,
    },
    {
      key: "expectedQtyQuintal",
      header: "Expected yield",
      render: (row) => <span className="tnum">{formatQty(row.expectedQtyQuintal)}</span>,
      sortValue: (row) => row.expectedQtyQuintal,
    },
    {
      key: "stage",
      header: "Stage",
      render: (row) => <Badge tone={stageTone[row.stage]}>{row.stage}</Badge>,
      sortValue: (row) => row.stage,
    },
  ];

  return (
    <Page
      title="Crop management"
      subtitle="Track every crop cycle from sowing to harvest across your farms."
      action={
        <Button size="sm" onClick={() => navigate("/farmer/crops/new")}>
          <Plus className="h-4 w-4" /> Add crop
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Crop cycles"
          value={String(cropRecords.length)}
          hint={`${active.length} active`}
          icon={<Sprout className="h-4 w-4" />}
        />
        <StatTile
          label="Area under crop"
          value={`${totalArea.toFixed(1)} ac`}
          hint="All cycles"
          tone="info"
        />
        <StatTile
          label="Expected yield"
          value={formatQty(expected)}
          hint="From active cycles"
          tone="accent"
          icon={<Wheat className="h-4 w-4" />}
        />
        <StatTile
          label="Harvested cycles"
          value={String(cropRecords.length - active.length)}
          hint="Moved to harvest records"
          tone="success"
        />
      </div>

      <DataTable
        rows={cropRecords}
        columns={columns}
        rowKey={(row) => row.id}
        onRowClick={(row) => setSelectedId(row.id)}
        searchText={(row) =>
          `${row.id} ${crops[row.crop].label} ${row.variety} ${row.season} ${farmName(row.farmId)}`
        }
        searchPlaceholder="Search crop, variety or farm"
        filters={[
          {
            key: "status",
            label: "statuses",
            options: [
              { value: "active", label: "Active" },
              { value: "harvested", label: "Harvested" },
            ],
            getValue: (row) => row.status,
          },
          {
            key: "season",
            label: "seasons",
            options: seasons.map((item) => ({ value: item, label: item })),
            getValue: (row) => row.season,
          },
        ]}
        exportName="farmer-crop-cycles"
        empty={{
          title: "No crop cycles yet",
          body: "Add a crop cycle with farm, sowing date and expected harvest to track its progress.",
          action: (
            <Button size="sm" onClick={() => navigate("/farmer/crops/new")}>
              <Plus className="h-4 w-4" /> Add crop
            </Button>
          ),
        }}
      />

      <Sheet
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `${crops[selected.crop].label} · ${selected.variety}` : "Crop cycle"}
        subtitle={selected ? `${selected.id} · ${farmName(selected.farmId)}` : undefined}
      >
        {selected ? (
          <div className="flex flex-col gap-4">
            <InfoGrid
              items={[
                { label: "Season", value: selected.season },
                { label: "Area", value: `${selected.areaAcres} acres` },
                { label: "Sown on", value: formatDate(selected.sownDate) },
                { label: "Expected harvest", value: formatDate(selected.expectedHarvestDate) },
                { label: "Expected yield", value: formatQty(selected.expectedQtyQuintal) },
                {
                  label: "Stage",
                  value: <Badge tone={stageTone[selected.stage]}>{selected.stage}</Badge>,
                },
                { label: "Status", value: selected.status === "active" ? "Active" : "Harvested" },
              ]}
            />
            <div className="flex flex-wrap gap-2">
              {selected.stage !== "Ready" ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const nextStage =
                      stages[Math.min(stages.length - 1, stages.indexOf(selected.stage) + 1)];
                    update("cropRecords", selected.id, { stage: nextStage });
                    toast(`Stage moved to ${nextStage}`);
                  }}
                >
                  Advance to{" "}
                  {stages[Math.min(stages.length - 1, stages.indexOf(selected.stage) + 1)]}
                </Button>
              ) : null}
              {selected.status === "active" ? (
                <Button
                  size="sm"
                  onClick={() => {
                    update("cropRecords", selected.id, { status: "harvested", stage: "Ready" });
                    toast("Crop cycle marked as harvested");
                  }}
                >
                  Mark harvested
                </Button>
              ) : null}
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  remove("cropRecords", selected.id);
                  toast("Crop cycle deleted", "info");
                  setSelectedId(null);
                }}
              >
                Delete cycle
              </Button>
            </div>
          </div>
        ) : null}
      </Sheet>
    </Page>
  );
}

/* ----------------------------------- Add crop ----------------------------------- */

export function AddCrop() {
  const navigate = useNavigate();
  const { farms, create, makeId, toast } = useStore();

  const fields = useMemo<FormField[]>(
    () => [
      {
        name: "farmId",
        label: "Farm",
        type: "select",
        required: true,
        span: 2,
        options: farms.map((farm) => ({ value: farm.id, label: `${farm.name} · ${farm.village}` })),
      },
      { name: "crop", label: "Crop", type: "select", required: true, options: cropOptions },
      { name: "variety", label: "Variety", required: true, placeholder: "e.g. Sharbati" },
      {
        name: "season",
        label: "Season",
        type: "select",
        required: true,
        options: seasons.map((item) => ({ value: item, label: item })),
      },
      {
        name: "areaAcres",
        label: "Area (acres)",
        type: "number",
        required: true,
        min: 0.1,
        step: "0.1",
      },
      { name: "sownDate", label: "Sowing date", type: "date", required: true },
      { name: "expectedHarvestDate", label: "Expected harvest", type: "date", required: true },
      {
        name: "expectedQtyQuintal",
        label: "Expected yield (qtl)",
        type: "number",
        required: true,
        min: 1,
        span: 2,
      },
    ],
    [farms],
  );

  const form = useForm(
    {
      farmId: farms[0]?.id ?? "",
      crop: "wheat",
      variety: crops.wheat.variety,
      season: "Rabi",
      areaAcres: "",
      sownDate: TODAY,
      expectedHarvestDate: addDays(TODAY, 120),
      expectedQtyQuintal: "",
    },
    fields,
  );

  const handleChange = (name: string, value: string) => {
    if (name === "crop") {
      form.setValue("crop", value);
      form.setValue("variety", crops[value as CropKey].variety);
      return;
    }
    form.setValue(name, value);
  };

  const submit = () => {
    if (!form.validate()) return;
    if (form.values.expectedHarvestDate <= form.values.sownDate) {
      form.setErrors((current) => ({
        ...current,
        expectedHarvestDate: "Harvest must be after sowing",
      }));
      return;
    }
    const id = makeId("CRP", []);
    const record: CropRecord = {
      id,
      farmId: form.values.farmId,
      crop: form.values.crop as CropKey,
      variety: form.values.variety.trim(),
      season: form.values.season as Season,
      areaAcres: Number(form.values.areaAcres),
      sownDate: form.values.sownDate,
      expectedHarvestDate: form.values.expectedHarvestDate,
      stage: "Sown",
      expectedQtyQuintal: Number(form.values.expectedQtyQuintal),
      status: "active",
    };
    create("cropRecords", record);
    toast(`${crops[record.crop].label} cycle added to your farm`);
    navigate("/farmer/crops");
  };

  return (
    <Page
      title="Add crop"
      subtitle="Create a crop cycle so you can follow its growth stage, expected yield and harvest window."
      extraCrumbs={[{ label: "Crop management", to: "/farmer/crops" }, { label: "Add crop" }]}
    >
      {farms.length === 0 ? (
        <EmptyState
          icon={<Tractor className="h-5 w-5" />}
          title="Add a farm first"
          body="Crop cycles belong to a farm. Register a farm, then add crops to it."
          action={
            <Button size="sm" onClick={() => navigate("/farmer/farms/new")}>
              Add farm
            </Button>
          }
        />
      ) : (
        <Card className="p-5">
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <FormFields
              fields={fields}
              values={form.values}
              errors={form.errors}
              onChange={handleChange}
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" size="lg">
                Add crop cycle
              </Button>
              <Button
                type="button"
                size="lg"
                variant="outline"
                onClick={() => navigate("/farmer/crops")}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}
    </Page>
  );
}

/* ------------------------------- Harvest management ------------------------------ */

export function HarvestManagement() {
  const navigate = useNavigate();
  const { harvestRecords, farms } = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = harvestRecords.find((item) => item.id === selectedId) ?? null;

  const farmName = (farmId: string) => farms.find((farm) => farm.id === farmId)?.name ?? farmId;
  const totalQty = harvestRecords.reduce((sum, item) => sum + item.qtyQuintal, 0);
  const avgMoisture =
    harvestRecords.length > 0
      ? harvestRecords.reduce((sum, item) => sum + item.moisturePct, 0) / harvestRecords.length
      : 0;
  const topGrades = harvestRecords.filter((item) => item.grade === "A+").length;
  const stored = harvestRecords
    .filter((item) => item.disposition === "In storage")
    .reduce((sum, item) => sum + item.qtyQuintal, 0);

  const columns: DataColumn<HarvestRecord>[] = [
    {
      key: "crop",
      header: "Harvest",
      primary: true,
      render: (row) => (
        <div>
          <p className="text-[13px] font-semibold">
            {crops[row.crop].label} · {row.variety}
          </p>
          <p className="text-[11px] text-muted">
            {row.id} · {farmName(row.farmId)}
          </p>
        </div>
      ),
      sortValue: (row) => crops[row.crop].label,
    },
    {
      key: "harvestDate",
      header: "Harvest date",
      render: (row) => <span className="tnum text-[12.5px]">{formatDate(row.harvestDate)}</span>,
      sortValue: (row) => row.harvestDate,
    },
    {
      key: "qtyQuintal",
      header: "Quantity",
      render: (row) => <span className="tnum font-semibold">{formatQty(row.qtyQuintal)}</span>,
      sortValue: (row) => row.qtyQuintal,
    },
    {
      key: "moisturePct",
      header: "Moisture",
      render: (row) => (
        <span className={`tnum font-semibold ${row.moisturePct > 13 ? "text-danger" : "text-ink"}`}>
          {row.moisturePct}%
        </span>
      ),
      sortValue: (row) => row.moisturePct,
    },
    {
      key: "grade",
      header: "Grade",
      render: (row) => <Badge tone={gradeTone[row.grade]}>Grade {row.grade}</Badge>,
      sortValue: (row) => row.grade,
    },
    {
      key: "disposition",
      header: "Disposition",
      render: (row) => <Badge tone="neutral">{row.disposition}</Badge>,
      sortValue: (row) => row.disposition,
    },
    {
      key: "method",
      header: "Method",
      render: (row) => <span className="text-[12.5px]">{row.method}</span>,
      sortValue: (row) => row.method,
    },
  ];

  return (
    <Page
      title="Harvest management"
      subtitle="Record every harvest with quantity, moisture, method and where the produce went next."
      action={
        <Button size="sm" onClick={() => navigate("/farmer/harvests/new")}>
          <Plus className="h-4 w-4" /> Add harvest
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Total harvested"
          value={formatQty(totalQty)}
          hint={`${harvestRecords.length} harvests`}
          icon={<Wheat className="h-4 w-4" />}
        />
        <StatTile
          label="Average moisture"
          value={`${avgMoisture.toFixed(1)}%`}
          hint="Safe below 12–13%"
          tone="info"
        />
        <StatTile
          label="Grade A+ harvests"
          value={String(topGrades)}
          hint="Premium quality"
          tone="success"
        />
        <StatTile
          label="Moved to storage"
          value={formatQty(stored)}
          hint="Stored or listed"
          tone="accent"
        />
      </div>

      <DataTable
        rows={harvestRecords}
        columns={columns}
        rowKey={(row) => row.id}
        onRowClick={(row) => setSelectedId(row.id)}
        searchText={(row) =>
          `${row.id} ${crops[row.crop].label} ${row.variety} ${row.disposition} ${farmName(row.farmId)}`
        }
        searchPlaceholder="Search crop, farm or disposition"
        filters={[
          {
            key: "disposition",
            label: "dispositions",
            options: dispositions.map((item) => ({ value: item, label: item })),
            getValue: (row) => row.disposition,
          },
          {
            key: "grade",
            label: "grades",
            options: ["A+", "A", "B", "C"].map((item) => ({ value: item, label: `Grade ${item}` })),
            getValue: (row) => row.grade,
          },
        ]}
        exportName="farmer-harvests"
        empty={{
          title: "No harvests recorded yet",
          body: "Add a harvest with quantity and moisture to get an instant AI grade preview.",
          action: (
            <Button size="sm" onClick={() => navigate("/farmer/harvests/new")}>
              <Plus className="h-4 w-4" /> Add harvest
            </Button>
          ),
        }}
      />

      <Sheet
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `${crops[selected.crop].label} harvest · ${selected.id}` : "Harvest"}
        subtitle={selected ? farmName(selected.farmId) : undefined}
      >
        {selected ? (
          <div className="flex flex-col gap-4">
            <InfoGrid
              items={[
                { label: "Variety", value: selected.variety },
                { label: "Harvest date", value: formatDate(selected.harvestDate) },
                { label: "Quantity", value: formatQty(selected.qtyQuintal) },
                { label: "Moisture", value: `${selected.moisturePct}%` },
                {
                  label: "Grade",
                  value: <Badge tone={gradeTone[selected.grade]}>Grade {selected.grade}</Badge>,
                },
                { label: "Method", value: selected.method },
                { label: "Disposition", value: selected.disposition },
                { label: "Linked lot", value: selected.lotId ?? "Not linked yet" },
              ]}
            />
            {selected.notes ? (
              <p className="rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] leading-relaxed text-muted">
                {selected.notes}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {selected.lotId ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate(`/farmer/lots/${selected.lotId}`)}
                >
                  View linked lot
                </Button>
              ) : (
                <Button size="sm" onClick={() => navigate("/farmer/lots?new=1")}>
                  Create produce lot
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={() => navigate("/farmer/harvests")}>
                Close
              </Button>
            </div>
          </div>
        ) : null}
      </Sheet>
    </Page>
  );
}

/* ---------------------------------- Add harvest --------------------------------- */

export function AddHarvest() {
  const navigate = useNavigate();
  const { farms, harvestRecords, create, makeId, toast } = useStore();

  const fields = useMemo<FormField[]>(
    () => [
      {
        name: "farmId",
        label: "Farm",
        type: "select",
        required: true,
        options: farms.map((farm) => ({ value: farm.id, label: `${farm.name} · ${farm.village}` })),
      },
      { name: "crop", label: "Crop", type: "select", required: true, options: cropOptions },
      { name: "variety", label: "Variety", required: true },
      { name: "harvestDate", label: "Harvest date", type: "date", required: true },
      { name: "qtyQuintal", label: "Quantity (qtl)", type: "number", required: true, min: 1 },
      {
        name: "moisturePct",
        label: "Moisture (%)",
        type: "number",
        required: true,
        min: 1,
        max: 40,
        step: "0.1",
      },
      {
        name: "method",
        label: "Harvest method",
        type: "select",
        required: true,
        options: methods.map((item) => ({ value: item, label: item })),
      },
      {
        name: "disposition",
        label: "Where did it go?",
        type: "select",
        required: true,
        options: dispositions.map((item) => ({ value: item, label: item })),
      },
      {
        name: "notes",
        label: "Notes",
        type: "textarea",
        span: 2,
        placeholder: "Grain condition, weather, labour notes…",
      },
    ],
    [farms],
  );

  const form = useForm(
    {
      farmId: farms[0]?.id ?? "",
      crop: "wheat",
      variety: crops.wheat.variety,
      harvestDate: TODAY,
      qtyQuintal: "",
      moisturePct: "10.5",
      method: "Combine",
      disposition: "At farm",
      notes: "",
    },
    fields,
  );

  const handleChange = (name: string, value: string) => {
    if (name === "crop") {
      form.setValue("crop", value);
      form.setValue("variety", crops[value as CropKey].variety);
      return;
    }
    if (name === "farmId") {
      form.setValue("farmId", value);
      const farm = farms.find((item) => item.id === value);
      if (farm?.crops[0]) {
        form.setValue("crop", farm.crops[0]);
        form.setValue("variety", crops[farm.crops[0]].variety);
      }
      return;
    }
    form.setValue(name, value);
  };

  const moisture = Number(form.values.moisturePct);
  const grade = previewGrade(
    form.values.crop as CropKey,
    Number.isFinite(moisture) && moisture > 0 ? moisture : 12,
  );

  const submit = () => {
    if (!form.validate()) return;
    const record: HarvestRecord = {
      id: makeId(
        "HRV",
        harvestRecords.map((item) => item.id),
      ),
      farmId: form.values.farmId,
      crop: form.values.crop as CropKey,
      variety: form.values.variety.trim(),
      harvestDate: form.values.harvestDate,
      qtyQuintal: Number(form.values.qtyQuintal),
      moisturePct: Number(form.values.moisturePct),
      grade,
      method: form.values.method as HarvestRecord["method"],
      disposition: form.values.disposition as HarvestRecord["disposition"],
      notes: form.values.notes.trim() || undefined,
    };
    create("harvestRecords", record);
    toast(`Harvest recorded · AI grade ${grade} (simulated)`);
    navigate("/farmer/harvests");
  };

  return (
    <Page
      title="Add harvest"
      subtitle="Log a harvest with quantity and moisture to get an instant AI-assisted grade preview."
      extraCrumbs={[
        { label: "Harvest management", to: "/farmer/harvests" },
        { label: "Add harvest" },
      ]}
    >
      {farms.length === 0 ? (
        <EmptyState
          icon={<Tractor className="h-5 w-5" />}
          title="Add a farm first"
          body="Harvests are recorded against a farm. Register a farm to continue."
          action={
            <Button size="sm" onClick={() => navigate("/farmer/farms/new")}>
              Add farm
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
          <Card className="p-5">
            <form
              className="flex flex-col gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                submit();
              }}
            >
              <FormFields
                fields={fields}
                values={form.values}
                errors={form.errors}
                onChange={handleChange}
              />
              <div className="flex flex-wrap gap-2">
                <Button type="submit" size="lg">
                  Save harvest
                </Button>
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  onClick={() => navigate("/farmer/harvests")}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </Card>
          <Card className="h-fit p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              AI grade preview
            </p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <p className="text-[14px] font-bold">Estimated grade</p>
              <Badge tone={gradeTone[grade]}>Grade {grade}</Badge>
            </div>
            <p className="mt-2 text-[12px] leading-relaxed text-muted">
              Based on {form.values.moisturePct || "0"}% moisture for{" "}
              {crops[form.values.crop as CropKey]?.label ?? "this crop"}. Grading is simulated for
              the demo. You can refine it later in AI Grade Preview.
            </p>
            <ul className="mt-3 flex flex-col gap-1.5 text-[12px] text-muted">
              <li>· ≤ 10.5% moisture → Grade A+</li>
              <li>· 10.6–12% → Grade A</li>
              <li>· 12.1–14% → Grade B</li>
              <li>· above 14% → Grade C (drying advised)</li>
            </ul>
          </Card>
        </div>
      )}
    </Page>
  );
}
