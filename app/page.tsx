import { getPlans } from "@/lib/catalog-source";
import { CustomPlanPanel } from "@/components/custom-plan-panel";
import { ExercisePanelProvider } from "@/components/exercise-panel-provider";
import { LoggingDateProvider } from "@/components/logging-date-provider";
import { PageNav } from "@/components/page-nav";
import { PlanPanels } from "@/components/plan-panels";
import { PlanView } from "@/components/plan-view";
import { generatePageMetadata, homeJsonLd } from "@/lib/site";
import { SITE } from "@/lib/site-config";
import { Dumbbell, Ghost } from "lucide-react";

export const generateMetadata = generatePageMetadata("/");

export default async function Page() {
  const plans = await getPlans();

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: homeJsonLd(SITE.origin) }}
      />
      <header className="mb-6 flex flex-col gap-3 sm:mb-10">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground sm:size-9">
              <Dumbbell className="size-4 sm:size-5" aria-hidden="true" />
            </span>
            <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground sm:text-sm">
              Rep Track
            </span>
          </div>
          <PageNav current="plan" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground text-balance sm:text-4xl">
          Weekly Training Program{" "}
          <Ghost
            className="inline size-6 animate-ghost-float align-[-0.1em] text-chart-2 motion-reduce:animate-none sm:size-8"
            aria-hidden="true"
            data-season-only="halloween"
          />
          <span
            className="inline-block origin-bottom animate-turkey-waddle motion-reduce:animate-none"
            aria-hidden="true"
            data-season-only="thanksgiving"
          >
            🦃
          </span>
          <span
            className="inline-block origin-bottom animate-tree-sway motion-reduce:animate-none"
            aria-hidden="true"
            data-season-only="christmas"
          >
            🎄
          </span>
        </h1>
        {/* Plan-neutral: which plan is active is a per-device preference the
            server can't know, so the day and exercise counts live on each
            plan's own line below, inside the reveal boundary. */}
        <p className="max-w-xl text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
          Log each set with its weight and reps — tap the{" "}
          <span className="font-semibold text-primary">+</span> on a move to start today&apos;s
          session. Every set shows what you lifted last time, so you can chase progressive overload.
        </p>
      </header>

      <LoggingDateProvider>
        <ExercisePanelProvider>
          <PlanPanels
            panels={[
              ...plans.map((plan) => ({ id: plan.id, content: <PlanView plan={plan} /> })),
              { id: "custom" as const, content: <CustomPlanPanel /> },
            ]}
          />
        </ExercisePanelProvider>
      </LoggingDateProvider>

      <footer className="mt-8 border-t border-border pt-5 text-xs text-muted-foreground sm:mt-12 sm:text-sm">
        Keep your form clean and rest enough between sets.
      </footer>
    </main>
  );
}
