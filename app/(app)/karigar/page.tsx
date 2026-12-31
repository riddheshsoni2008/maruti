import { Suspense } from "react";
import Link from "next/link";
import { PartyForm } from "@/components/forms";
import {
  Empty,
  GhatBar,
  LevelTag,
  Loading,
  PageTitle,
  Stat,
  TableCard,
} from "@/components/ui";
import {
  getKarigarListWithWork,
  type KarigarSalaryBalance,
  type PartyRow,
} from "@/lib/data";
import { grams, niceMonth, rupees } from "@/lib/format";

function KarigarGoldCell({ p }: { p: PartyRow }) {
  if (p.goldWeightOutMg === 0 && p.goldWeightInMg === 0) {
    return <span className="text-muted">—</span>;
  }
  if (p.goldWeightMg === 0) {
    return (
      <>
        <span className="text-pos">Settled</span>
        <div className="text-xs text-muted">
          {grams(p.goldWeightOutMg)} given · {grams(p.goldWeightInMg)} ret.
        </div>
      </>
    );
  }
  if (p.goldWeightMg > 0) {
    return (
      <>
        <span className="font-medium text-accent">{grams(p.goldWeightMg)}</span>{" "}
        <span className="text-xs text-muted">
          {p.goldWeightInMg > 0 ? "overall ghat" : "pending"}
        </span>
        <div className="text-xs text-muted">
          {grams(p.goldWeightOutMg)} given
          {p.goldWeightInMg > 0 ? ` · ${grams(p.goldWeightInMg)} ret.` : ""}
        </div>
      </>
    );
  }
  return (
    <span className="font-medium text-neg">
      {grams(p.goldWeightMg)} <span className="text-xs font-normal">extra ret.</span>
    </span>
  );
}

function SalaryStatus({ s }: { s: KarigarSalaryBalance }) {
  if (s.payablePaise > 0) {
    return (
      <span className="tabular-nums">
        <span className="font-medium">{rupees(s.payablePaise)}</span>
        <span className="ml-1 text-xs text-muted">due</span>
      </span>
    );
  }
  if (s.payablePaise < 0) {
    return (
      <span className="tabular-nums text-neg">
        <span className="font-medium">{rupees(s.payablePaise)}</span>
        <span className="ml-1 text-xs">advance upad</span>
      </span>
    );
  }
  if (s.basePaise > 0 || s.totalUpadPaise > 0) {
    return <span className="text-pos">Settled</span>;
  }
  return <span className="text-muted">—</span>;
}

export default function Page() {
  return (
    <>
      <PageTitle
        title="Karigar"
        hint="Gold given/returned, ghat limit on running orders, and salary / upad status."
        right={
          <Link href="/salary" className="btn-quiet border border-border">
            Salary &amp; upad →
          </Link>
        }
      />
      <PartyForm type="karigar" />
      <div className="mt-4">
        <Suspense fallback={<Loading />}>
          <KarigarList />
        </Suspense>
      </div>
    </>
  );
}

async function KarigarList() {
  const { rows, settings, month } = await getKarigarListWithWork();
  if (rows.length === 0) {
    return <Empty>No karigar yet. Add the first one above.</Empty>;
  }

  const totalActiveWeightMg = rows.reduce((t, r) => t + r.active.activeWeightMg, 0);
  const totalAllowedGhatMg = rows.reduce((t, r) => t + r.active.allowedGhatMg, 0);
  const totalUsedGhatMg = rows.reduce((t, r) => t + r.active.usedGhatMg, 0);
  const totalActiveOrders = rows.reduce((t, r) => t + r.active.activeOrders, 0);

  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat
          label="Total running work"
          sub={`${totalActiveOrders} active order${totalActiveOrders === 1 ? "" : "s"}`}
        >
          {grams(totalActiveWeightMg)}
        </Stat>
        <Stat
          label="Allowed ghat (active)"
          sub={`${settings.ghatLimitMg} mg per 100 g · delivered excluded`}
        >
          {totalAllowedGhatMg} mg
        </Stat>
        <Stat
          label="Active ghat used"
          className="col-span-2 sm:col-span-1"
          sub={
            totalUsedGhatMg > totalAllowedGhatMg
              ? `${totalUsedGhatMg - totalAllowedGhatMg} mg over`
              : `${totalAllowedGhatMg - totalUsedGhatMg} mg remaining`
          }
        >
          <span className={totalUsedGhatMg > totalAllowedGhatMg ? "text-neg" : ""}>
            {totalUsedGhatMg} mg
          </span>
        </Stat>
      </div>

      {/* Mobile card list */}
      <div className="space-y-3 md:hidden">
        {rows.map((p) => {
          const a = p.active;
          return (
            <Link
              key={p.id}
              href={`/karigar/${p.id}`}
              className="card block p-4 transition-colors hover:border-accent/40"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold">{p.name}</div>
                  {p.phone && <div className="text-xs text-muted">{p.phone}</div>}
                </div>
                <div className="text-right text-sm">
                  <KarigarGoldCell p={p} />
                </div>
              </div>
              <div className="mt-3 border-t border-border pt-3">
                <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs tabular-nums">
                  <span className="text-muted">
                    Running: <strong className="text-text">{grams(a.activeWeightMg)}</strong> ({a.activeOrders})
                    {a.deliveredCount > 0 && ` · ${a.deliveredCount} delivered excl.`}
                  </span>
                  <span className="whitespace-nowrap">
                    {a.usedGhatMg} / {a.allowedGhatMg} mg
                  </span>
                </div>
                <GhatBar ghatMg={a.usedGhatMg} limitMg={a.allowedGhatMg} level={a.level} />
                {a.level !== "ok" && (
                  <div className="mt-1.5">
                    <LevelTag level={a.level} />
                  </div>
                )}
              </div>
              <div className="mt-2.5 flex items-center justify-between border-t border-border pt-2.5 text-xs">
                <span className="text-muted">Salary ({niceMonth(month)})</span>
                <SalaryStatus s={p.salary} />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Desktop table */}
      <div className="hidden md:block">
        <TableCard label="Karigar list with running ghat allowance">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Phone</th>
                <th className="num">Running work</th>
                <th className="num">Allowed ghat</th>
                <th>Active ghat used</th>
                <th className="num">Salary / upad</th>
                <th className="num">Gold / overall ghat</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const a = p.active;
                return (
                  <tr key={p.id}>
                    <td>
                      <Link
                        href={`/karigar/${p.id}`}
                        className="font-medium hover:text-accent"
                      >
                        {p.name}
                      </Link>
                    </td>
                    <td className="text-muted">{p.phone || "—"}</td>
                    <td className="num">
                      {a.activeOrders > 0 ? (
                        <>
                          <span className="font-medium">{grams(a.activeWeightMg)}</span>
                          <div className="text-xs text-muted">
                            {a.activeOrders} running
                            {a.deliveredCount > 0 && ` · ${a.deliveredCount} del. excl.`}
                          </div>
                        </>
                      ) : (
                        <span className="text-muted">
                          0.000 g
                          {a.deliveredCount > 0 && (
                            <div className="text-xs">{a.deliveredCount} del. excl.</div>
                          )}
                        </span>
                      )}
                    </td>
                    <td className="num">
                      <span className="font-medium">{a.allowedGhatMg} mg</span>
                      <div className="text-xs text-muted">
                        @ {settings.ghatLimitMg} mg/100g
                      </div>
                    </td>
                    <td className="min-w-44">
                      <div className="mb-1 flex items-center justify-between gap-2 text-xs whitespace-nowrap tabular-nums">
                        <span>
                          {a.usedGhatMg} / {a.allowedGhatMg} mg
                        </span>
                        <LevelTag level={a.level} />
                      </div>
                      <GhatBar ghatMg={a.usedGhatMg} limitMg={a.allowedGhatMg} level={a.level} />
                    </td>
                    <td className="num">
                      <SalaryStatus s={p.salary} />
                      {p.salary.basePaise > 0 && (
                        <div className="text-xs text-muted">
                          {rupees(p.salary.basePaise)} / mo
                        </div>
                      )}
                    </td>
                    <td className="num">
                      <KarigarGoldCell p={p} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableCard>
      </div>
      <p className="mt-2 text-xs text-muted">
        Allowed ghat = running work weight ÷ 100 g × {settings.ghatLimitMg} mg.
        Delivered &amp; closed orders are not counted.
      </p>
    </>
  );
}
