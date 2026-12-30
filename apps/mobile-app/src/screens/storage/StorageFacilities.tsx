import { useState } from "react";
import { MapPin, Plus, Snowflake, Star, Wind } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Badge, Button, Card, Field, Progress, Sheet, TextInput } from "../../components/ui";
import { pricingRows } from "../../data/mock";
import { formatINR, formatQty } from "../../lib/format";
import { useStore } from "../../store/store";

export function StorageFacilities() {
  const navigate = useNavigate();
  const { toast, facilities } = useStore();
  const [pricingOpen, setPricingOpen] = useState(false);
  const [rates, setRates] = useState<Record<string, string>>(() =>
    Object.fromEntries(pricingRows.map((row) => [row.id, String(row.rate)])),
  );

  const mine = facilities.filter((facility) => facility.mine);

  return (
    <div>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight">Facilities</h1>
          <p className="mt-1 text-[12.5px] text-muted">Chambers, capacity &amp; pricing</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setPricingOpen(true)}>
            Pricing
          </Button>
          <Button size="sm" onClick={() => navigate("/storage/facilities/new")}>
            <Plus className="h-4 w-4" /> Add facility
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {mine.map((facility) => {
          const used = facility.totalQuintal - facility.availableQuintal;
          return (
            <Card key={facility.id} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="truncate text-[14.5px] font-bold">{facility.name}</h2>
                  <p className="mt-0.5 flex items-center gap-1 text-[11.5px] text-muted">
                    <MapPin className="h-3 w-3 shrink-0" /> {facility.address}, {facility.district}
                  </p>
                </div>
                <Badge tone="brand">
                  <Star className="h-3 w-3 fill-current" /> {facility.rating}
                </Badge>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                <Badge tone="info">{facility.tempRange}</Badge>
                <Badge tone="accent">{formatINR(facility.ratePerQuintalMonth)}/qtl/mo</Badge>
                <Badge tone="neutral">{facility.chambers.length} chambers</Badge>
              </div>

              <div className="mt-3.5">
                <div className="flex items-center justify-between text-[11.5px] font-medium text-muted">
                  <span>Occupancy</span>
                  <span className="tnum font-bold text-ink">
                    {formatQty(used)} / {formatQty(facility.totalQuintal)}
                  </span>
                </div>
                <div className="mt-1.5">
                  <Progress value={Math.round((used / facility.totalQuintal) * 100)} />
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-3 border-t border-line pt-3.5">
                {facility.chambers.map((chamber) => {
                  const chamberPct = Math.round(
                    (chamber.occupiedQuintal / chamber.capacityQuintal) * 100,
                  );
                  return (
                    <div key={chamber.id}>
                      <div className="flex items-center justify-between gap-2">
                        <p className="flex min-w-0 items-center gap-1.5 text-[12.5px] font-semibold">
                          {chamber.name.includes("Ambient") ? (
                            <Wind className="h-3.5 w-3.5 shrink-0 text-muted" />
                          ) : (
                            <Snowflake className="h-3.5 w-3.5 shrink-0 text-info" />
                          )}
                          <span className="truncate">{chamber.name}</span>
                        </p>
                        <span className="tnum shrink-0 text-[11.5px] font-bold">{chamberPct}%</span>
                      </div>
                      <div className="mt-1.5">
                        <Progress value={chamberPct} tone={chamberPct >= 90 ? "accent" : "brand"} />
                      </div>
                      <p className="tnum mt-1 text-[11px] text-muted">
                        {formatQty(chamber.occupiedQuintal)} of {formatQty(chamber.capacityQuintal)}{" "}
                        · {chamber.tempC}°C
                      </p>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-3.5">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigate(`/storage/facilities/${facility.id}/layout`)}
                >
                  Warehouse layout
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate(`/storage/facilities/${facility.id}`)}
                >
                  Manage facility
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="mt-4">
        <h2 className="text-[14px] font-bold">Upcoming maintenance</h2>
        <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
          Chamber 4 de-frosting is scheduled for 30 Mar, 6:00 AM. Produce is safe during the
          45-minute cycle. Maintenance scheduling is simulated in this demo.
        </p>
      </Card>

      <Sheet
        open={pricingOpen}
        onClose={() => setPricingOpen(false)}
        title="Pricing & charges"
        subtitle="Rates shown to farmers when they book storage. Changes stay in this browser session."
      >
        <div className="flex flex-col gap-3.5">
          {pricingRows.map((row) => (
            <Field key={row.id} label={row.label} hint={row.unit}>
              <TextInput
                value={rates[row.id] ?? ""}
                onChange={(event) =>
                  setRates((current) => ({ ...current, [row.id]: event.target.value }))
                }
                inputMode="numeric"
              />
            </Field>
          ))}
          <Button
            full
            size="lg"
            onClick={() => {
              setPricingOpen(false);
              toast("Pricing updated (demo)");
            }}
          >
            Save pricing
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
