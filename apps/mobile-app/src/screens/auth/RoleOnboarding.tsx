import { ArrowLeft, ArrowRight, Check, Sparkles } from "lucide-react";
import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Button, Card, Progress } from "../../components/ui";
import { roleLabels } from "../../config/nav";
import { cn } from "../../lib/cn";
import { useStore } from "../../store/store";
import type { RoleKey } from "../../types";
import { AuthLayout } from "./AuthLayout";

interface Question {
  question: string;
  hint: string;
  options: string[];
}

const onboardingQuestions: Record<RoleKey, Question[]> = {
  farmer: [
    {
      question: "What do you grow most?",
      hint: "We'll tailor crop forms and price alerts.",
      options: ["Wheat & potato", "Rice & maize", "Mustard & pulses", "Vegetables"],
    },
    {
      question: "How do you mostly irrigate?",
      hint: "Used for irrigation advisories.",
      options: ["Canal", "Borewell", "Drip", "Rainfed"],
    },
    {
      question: "Typical season volume",
      hint: "Helps us suggest storage and transport.",
      options: ["Under 100 qtl", "100–500 qtl", "500–2,000 qtl", "2,000+ qtl"],
    },
  ],
  buyer: [
    {
      question: "What do you buy most?",
      hint: "We'll prioritise matching lots.",
      options: ["Wheat & mustard", "Potato & vegetables", "Rice & maize", "Mixed basket"],
    },
    {
      question: "Main buying region",
      hint: "Used to show nearby suppliers.",
      options: ["Mathura & Agra", "Delhi NCR", "Kanpur belt", "Pan-India"],
    },
    {
      question: "Monthly procurement",
      hint: "Helps size your requirements.",
      options: ["Under 200 qtl", "200–800 qtl", "800–2,000 qtl", "2,000+ qtl"],
    },
  ],
  transporter: [
    {
      question: "What does your fleet carry?",
      hint: "We'll match loads to your vehicles.",
      options: ["General trucks", "Container trucks", "Reefer trucks", "Mixed fleet"],
    },
    {
      question: "Main routes you run",
      hint: "Used for load recommendations.",
      options: ["Mathura → Agra", "Mathura → Delhi", "UP → Rajasthan", "Long haul"],
    },
    {
      question: "Vehicles owned",
      hint: "Used for fleet setup tips.",
      options: ["1–2", "3–5", "6–10", "10+"],
    },
  ],
  storage: [
    {
      question: "What type of facility do you run?",
      hint: "We'll configure chambers and sensors.",
      options: ["Cold storage", "Ambient warehouse", "Multi-commodity hub", "Both cold & ambient"],
    },
    {
      question: "Where is your facility?",
      hint: "Used to list you in storage discovery.",
      options: ["Mathura", "Agra", "Vrindavan", "Other district"],
    },
    {
      question: "Total storage capacity",
      hint: "Used to set capacity targets.",
      options: ["Under 1,000 qtl", "1,000–3,000 qtl", "3,000–6,000 qtl", "6,000+ qtl"],
    },
  ],
  fpo: [
    {
      question: "What do your members grow?",
      hint: "We'll configure aggregation pools.",
      options: ["Wheat & potato", "Mustard & wheat", "Rice & maize", "Mixed produce"],
    },
    {
      question: "How many villages do you cover?",
      hint: "Used for member directory setup.",
      options: ["1–3 villages", "4–7 villages", "8–15 villages", "15+ villages"],
    },
    {
      question: "How many farmer members?",
      hint: "Used for organisation profile.",
      options: ["Under 50", "50–150", "150–500", "500+"],
    },
  ],
};

export function RoleOnboarding() {
  const navigate = useNavigate();
  const { sessionAccount, toast } = useStore();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);

  if (!sessionAccount) return <Navigate to="/login" replace />;
  if (!sessionAccount.verified) return <Navigate to="/verify-email" replace />;
  const role: RoleKey = sessionAccount.role;
  const questions = onboardingQuestions[role];
  const current = questions[step];
  const total = questions.length;
  const selected = answers[step];

  const pick = (option: string) => {
    setAnswers((currentAnswers) => {
      const next = [...currentAnswers];
      next[step] = option;
      return next;
    });
  };

  const next = () => {
    if (!selected) return;
    if (step < total - 1) {
      setStep((value) => value + 1);
      return;
    }
    toast("Onboarding answers saved");
    navigate("/onboarding/profile", { replace: false });
  };

  return (
    <AuthLayout
      title={`Set up your ${roleLabels[role].toLowerCase()} workspace`}
      subtitle="Three quick questions so your dashboard and alerts match how you work."
      footer={
        <p className="text-center text-[12.5px] text-muted">
          <button
            type="button"
            onClick={() => navigate("/onboarding/profile")}
            className="font-semibold text-brand hover:underline dark:text-mintStrong"
          >
            Skip for now
          </button>
        </p>
      }
    >
      <Card className="p-5 lg:p-6">
        <div className="flex items-center justify-between text-[11.5px] font-semibold text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" /> Role onboarding
          </span>
          <span className="tnum">
            Step {step + 1} of {total}
          </span>
        </div>
        <div className="mt-2">
          <Progress value={((step + 1) / total) * 100} />
        </div>

        <h2 className="mt-5 font-display text-[18px] font-bold leading-snug">{current.question}</h2>
        <p className="mt-1 text-[12.5px] text-muted">{current.hint}</p>

        <div className="mt-4 flex flex-col gap-2" role="radiogroup" aria-label={current.question}>
          {current.options.map((option) => {
            const active = selected === option;
            return (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => pick(option)}
                className={cn(
                  "flex items-center gap-3 rounded-2xl border px-4 py-3 text-left text-[13.5px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                  active
                    ? "border-brand bg-mint text-brand dark:text-mintStrong"
                    : "border-line bg-surface2/50 hover:bg-surface2",
                )}
              >
                <span
                  className={cn(
                    "grid h-5 w-5 shrink-0 place-items-center rounded-full border",
                    active ? "border-brand bg-brand text-brandInk" : "border-line bg-surface",
                  )}
                >
                  {active ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
                </span>
                {option}
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex gap-2">
          <Button
            variant="outline"
            onClick={() => (step === 0 ? navigate("/verify-email") : setStep((value) => value - 1))}
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <Button full onClick={next} disabled={!selected}>
            {step === total - 1 ? "Continue to profile setup" : "Next"}{" "}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </Card>
    </AuthLayout>
  );
}
