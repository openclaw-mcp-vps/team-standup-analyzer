import Link from "next/link";

const faqItems = [
  {
    question: "How quickly can we get insights after setup?",
    answer:
      "You get useful trend signals within three days, and reliable burnout/process patterns after about two weeks of standup logs."
  },
  {
    question: "Can this work with Slack or Microsoft Teams standups?",
    answer:
      "Yes. The app exposes ingestion endpoints so your existing standup bot or workflow can post updates directly into the analytics engine."
  },
  {
    question: "What makes this better than spreadsheet tracking?",
    answer:
      "Spreadsheets capture snapshots. Team Standup Analyzer continuously detects trend shifts, recurring blockers, and burnout indicators automatically."
  },
  {
    question: "How is pricing structured?",
    answer:
      "A single plan at $12/month gives one team full access to the dashboard, pattern analysis, and webhook integrations."
  }
];

export default function HomePage() {
  return (
    <main className="min-h-screen px-6 pb-16 pt-8 text-slate-100">
      <div className="mx-auto max-w-6xl">
        <header className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl shadow-slate-950/40 md:p-10">
          <nav className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-300">Team Standup Analyzer</p>
            <div className="flex items-center gap-3">
              <Link
                href="/dashboard"
                className="rounded-md border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
              >
                Dashboard
              </Link>
              <a
                href={process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK}
                target="_blank"
                rel="noreferrer"
                className="rounded-md bg-teal-400 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-teal-300"
              >
                Buy for $12/mo
              </a>
            </div>
          </nav>

          <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-center">
            <div>
              <h1 className="text-4xl font-bold leading-tight md:text-5xl">
                Analyze daily standup patterns for team health before burnout hits delivery.
              </h1>
              <p className="mt-4 max-w-xl text-base text-slate-300 md:text-lg">
                Team Standup Analyzer converts daily updates into signals on attendance drift, blocker concentration, and execution
                reliability so engineering managers can intervene early.
              </p>
              <div className="mt-6 flex flex-wrap gap-3 text-sm">
                <span className="rounded-full border border-slate-700 bg-slate-950/80 px-3 py-1 text-slate-200">For engineering managers</span>
                <span className="rounded-full border border-slate-700 bg-slate-950/80 px-3 py-1 text-slate-200">For scrum masters</span>
                <span className="rounded-full border border-slate-700 bg-slate-950/80 px-3 py-1 text-slate-200">For team leads</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-950 p-5">
              <p className="text-xs uppercase tracking-[0.14em] text-slate-400">This month’s impact snapshot</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
                <Metric label="Avg attendance trend" value="-9%" hint="Flagged in 48h" color="text-rose-300" />
                <Metric label="Recurring blockers" value="3" hint="Across 2 squads" color="text-amber-300" />
                <Metric label="Completion stability" value="+12%" hint="After unblock drill" color="text-teal-300" />
              </div>
            </div>
          </div>
        </header>

        <section className="mt-14 grid gap-6 md:grid-cols-3">
          <ProblemCard
            title="Hidden burnout signals"
            text="Missed standups and shrinking completion rates are often early burnout indicators, but they are easy to miss in chat threads."
          />
          <ProblemCard
            title="Manual tracking overhead"
            text="Leads spend valuable time maintaining standup spreadsheets instead of coaching teams through blockers and delivery risk."
          />
          <ProblemCard
            title="No shared team-health narrative"
            text="Without consistent metrics, retrospectives become opinion-based and process fixes fail to stick sprint over sprint."
          />
        </section>

        <section className="mt-16 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 md:p-10">
          <h2 className="text-3xl font-bold">A focused system for standup intelligence</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            <SolutionCard
              title="Attendance and delivery telemetry"
              text="Track who attended, who missed, and whether commitments are completed at a sustainable pace."
            />
            <SolutionCard
              title="Automated blocker pattern detection"
              text="Surface recurring blockers by frequency so process debt and dependency issues become visible quickly."
            />
            <SolutionCard
              title="Actionable team-health guidance"
              text="Get practical recommendations tied to trendline changes, not generic productivity tips."
            />
          </div>
        </section>

        <section className="mt-16 rounded-2xl border border-teal-500/30 bg-gradient-to-br from-teal-500/10 via-slate-900/80 to-slate-950 p-8">
          <p className="text-sm uppercase tracking-[0.16em] text-teal-300">Simple pricing</p>
          <div className="mt-3 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <h3 className="text-3xl font-bold">$12 / month</h3>
              <p className="mt-2 max-w-xl text-slate-300">
                One plan for one team: standup logging, analytics dashboard, blocker trends, and webhook support for Slack/Teams workflows.
              </p>
            </div>
            <a
              href={process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center justify-center rounded-md bg-teal-400 px-6 text-base font-semibold text-slate-950 hover:bg-teal-300"
            >
              Start paid plan
            </a>
          </div>
        </section>

        <section className="mt-16">
          <h2 className="text-2xl font-bold">FAQ</h2>
          <div className="mt-5 space-y-3">
            {faqItems.map((item) => (
              <article key={item.question} className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
                <h3 className="text-base font-semibold">{item.question}</h3>
                <p className="mt-2 text-sm text-slate-300">{item.answer}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

function Metric({
  label,
  value,
  hint,
  color
}: {
  label: string;
  value: string;
  hint: string;
  color: string;
}) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
      <p className="text-xs text-slate-400">{label}</p>
      <p className={`mt-2 text-2xl font-bold ${color}`}>{value}</p>
      <p className="text-xs text-slate-500">{hint}</p>
    </div>
  );
}

function ProblemCard({ title, text }: { title: string; text: string }) {
  return (
    <article className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-2 text-sm text-slate-300">{text}</p>
    </article>
  );
}

function SolutionCard({ title, text }: { title: string; text: string }) {
  return (
    <article className="rounded-xl border border-slate-800 bg-slate-950/70 p-5">
      <h3 className="text-base font-semibold text-slate-100">{title}</h3>
      <p className="mt-2 text-sm text-slate-300">{text}</p>
    </article>
  );
}
