import { useMemo, useState } from "react";
import { Plus, Search, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  SelectInput,
  Sheet,
  TextInput,
} from "../../components/ui";
import { cropKeys, crops } from "../../data/mock";
import { formatQty, gradeTone } from "../../lib/format";
import { useStore } from "../../store/store";
import type { CropKey, Grade } from "../../types";

interface MemberForm {
  name: string;
  village: string;
  crop: CropKey;
  contribution: string;
  grade: Grade;
}

const emptyForm: MemberForm = {
  name: "",
  village: "",
  crop: "wheat",
  contribution: "",
  grade: "A",
};

export function FpoMembers() {
  const navigate = useNavigate();
  const { members, addMember, toast } = useStore();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<MemberForm>(emptyForm);
  const [errors, setErrors] = useState<Partial<Record<keyof MemberForm, string>>>({});

  const query = search.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      members.filter(
        (member) =>
          !query ||
          member.name.toLowerCase().includes(query) ||
          member.village.toLowerCase().includes(query) ||
          member.primaryCrop.includes(query),
      ),
    [members, query],
  );

  const activeCount = members.filter((member) => member.active).length;

  const update = (key: keyof MemberForm, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const submit = () => {
    const nextErrors: Partial<Record<keyof MemberForm, string>> = {};
    const contribution = Number(form.contribution);
    if (!form.name.trim()) nextErrors.name = "Enter the farmer's name";
    if (!form.village.trim()) nextErrors.village = "Enter the village";
    if (!Number.isFinite(contribution) || contribution <= 0)
      nextErrors.contribution = "Contribution must be above 0 qtl";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    addMember({
      name: form.name.trim(),
      village: form.village.trim(),
      primaryCrop: form.crop,
      contributionQuintal: contribution,
      grade: form.grade,
    });
    toast(`${form.name.trim()} added as an FPO member`);
    setForm(emptyForm);
    setOpen(false);
  };

  return (
    <div>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight">Farmer members</h1>
          <p className="tnum mt-1 text-[12.5px] text-muted">
            {members.length} registered · {activeCount} active this season
          </p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" strokeWidth={2.4} /> Add member
        </Button>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <TextInput
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search name, village or crop"
          aria-label="Search members"
          className="pl-10"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="No members found"
            body="Try a different name, village or crop, or add a new farmer to the FPO."
            action={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setSearch("");
                  setOpen(true);
                }}
              >
                Add a member
              </Button>
            }
          />
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-2.5">
          {filtered.map((member) => (
            <Card key={member.id} className="p-3.5">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-mint text-[12px] font-bold text-brand dark:text-brandInk">
                  {member.name
                    .split(" ")
                    .map((part) => part[0])
                    .join("")
                    .slice(0, 2)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-[13.5px] font-bold">{member.name}</p>
                    <Badge tone={gradeTone[member.grade]}>{member.grade}</Badge>
                  </div>
                  <p className="truncate text-[11.5px] text-muted">
                    {member.village} · {crops[member.primaryCrop].label}
                  </p>
                </div>
                <div className="text-right">
                  <p className="tnum text-[12.5px] font-bold">
                    {formatQty(member.contributionQuintal)}
                  </p>
                  <Badge tone={member.active ? "success" : "neutral"} className="mt-1">
                    {member.active ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </div>
              <div className="mt-3 flex justify-end border-t border-line/60 pt-3">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigate(`/fpo/members/${member.id}`)}
                >
                  View member
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Add farmer member"
        subtitle="Member records are saved in this browser for the demo."
      >
        <div className="flex flex-col gap-3.5">
          <Field label="Full name" error={errors.name}>
            <TextInput
              value={form.name}
              onChange={(event) => update("name", event.target.value)}
              placeholder="e.g. Radha Devi"
            />
          </Field>
          <Field label="Village" error={errors.village}>
            <TextInput
              value={form.village}
              onChange={(event) => update("village", event.target.value)}
              placeholder="e.g. Chhata"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Primary crop">
              <SelectInput
                value={form.crop}
                onChange={(event) => update("crop", event.target.value)}
              >
                {cropKeys.map((key) => (
                  <option key={key} value={key}>
                    {crops[key].label}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Grade">
              <SelectInput
                value={form.grade}
                onChange={(event) => update("grade", event.target.value)}
              >
                {(["A+", "A", "B", "C"] as Grade[]).map((grade) => (
                  <option key={grade} value={grade}>
                    Grade {grade}
                  </option>
                ))}
              </SelectInput>
            </Field>
          </div>
          <Field label="Contribution this season (qtl)" error={errors.contribution}>
            <TextInput
              value={form.contribution}
              onChange={(event) => update("contribution", event.target.value)}
              inputMode="numeric"
              placeholder="120"
            />
          </Field>
          <Button full size="lg" onClick={submit}>
            Add member
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
