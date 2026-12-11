"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import rawUpdates from "@/data/updates.json";
import {
  ChangeType,
  FIELD_LABELS,
  UpdatesHistory,
  formatValue,
} from "@/lib/updates";

const history = rawUpdates as UpdatesHistory;
const syncsDesc = [...(history.syncs ?? [])].sort((a, b) => b.date.localeCompare(a.date));
const schools = Array.from(new Set(syncsDesc.flatMap((s) => s.changes.map((c) => c.school)))).filter(Boolean).sort();
const allTime = syncsDesc.reduce(
  (acc, s) => ({
    added: acc.added + s.totals.added,
    removed: acc.removed + s.totals.removed,
    changed: acc.changed + s.totals.changed,
  }),
  { added: 0, removed: 0, changed: 0 },
);

function weekLabel(dateText: string): string {
  const date = new Date(`${dateText}T00:00:00`);
  const shift = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - shift);
  return date.toISOString().slice(0, 10);
}

const weekly = (() => {
  const weeks = new Map<string, { week: string; added: number; removed: number; changed: number }>();
  for (const sync of [...syncsDesc].reverse()) {
    const week = weekLabel(sync.date);
    const row = weeks.get(week) ?? { week: week.slice(5), added: 0, removed: 0, changed: 0 };
    row.added += sync.totals.added;
    row.removed += sync.totals.removed;
    row.changed += sync.totals.changed;
    weeks.set(week, row);
  }
  return [...weeks.values()];
})();

const badgeClass = (type: ChangeType) =>
  type === "added"
    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
    : type === "removed"
      ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
      : "bg-amber-500/15 text-amber-600 dark:text-amber-400";

const PAGE_SIZE = 5;

export default function UpdatesPage() {
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | ChangeType>("all");
  const [schoolFilter, setSchoolFilter] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const applyFilter = (update: () => void) => {
    update();
    setVisibleCount(PAGE_SIZE);
  };

  const filteredSyncs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return syncsDesc
      .map((sync) => ({
        ...sync,
        changes: sync.changes.filter((change) => {
          if (typeFilter !== "all" && change.type !== typeFilter) return false;
          if (schoolFilter && change.school !== schoolFilter) return false;
          if (q && !change.code.toLowerCase().includes(q) && !change.name.toLowerCase().includes(q)) return false;
          return true;
        }),
      }))
      .filter((sync) => sync.changes.length > 0);
  }, [query, typeFilter, schoolFilter]);

  const selectClass =
    "rounded-full bg-white/80 dark:bg-white/5 border border-black/10 dark:border-white/10 px-4 py-2 text-sm text-neutral-900 dark:text-neutral-100";

  return (
    <div className="min-h-screen py-12">
      <div className="container mx-auto px-4 max-w-5xl">
        <h1 className="text-4xl font-bold text-black dark:text-white mb-2">Catalog Updates</h1>
        <p className="text-neutral-600 dark:text-neutral-400 mb-8">
          {syncsDesc.length} daily syncs tracked
          {syncsDesc.length > 0 && ` · ${syncsDesc[syncsDesc.length - 1].date} → ${syncsDesc[0].date}`}
          {" · "}
          {allTime.added} added · {allTime.removed} removed · {allTime.changed} changed all-time
        </p>

        {syncsDesc.length === 0 ? (
          <div className="glass-panel p-8 text-center text-neutral-500 dark:text-neutral-400">
            No catalog updates recorded yet. Check back after the next daily sync.
          </div>
        ) : (
          <>
            <div className="glass-panel p-6 mb-6">
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4">Changes per week</h2>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={weekly}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="added" stackId="a" fill="#10b981" name="Added" />
                  <Bar dataKey="removed" stackId="a" fill="#f43f5e" name="Removed" />
                  <Bar dataKey="changed" stackId="a" fill="#f59e0b" name="Changed" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="flex flex-wrap gap-3 mb-6">
              <input
                type="text"
                value={query}
                onChange={(e) => applyFilter(() => setQuery(e.target.value))}
                placeholder="Search code or name (e.g. ACCT101)"
                className="flex-1 min-w-[220px] rounded-full bg-white/80 dark:bg-white/5 border border-black/10 dark:border-white/10 px-5 py-2 text-sm text-neutral-900 dark:text-neutral-100"
              />
              <select
                value={typeFilter}
                onChange={(e) => applyFilter(() => setTypeFilter(e.target.value as "all" | ChangeType))}
                className={selectClass}
              >
                <option value="all">All changes</option>
                <option value="added">Added</option>
                <option value="removed">Removed</option>
                <option value="changed">Changed</option>
              </select>
              <select
                value={schoolFilter}
                onChange={(e) => applyFilter(() => setSchoolFilter(e.target.value))}
                className={selectClass}
              >
                <option value="">All schools</option>
                {schools.map((school) => (
                  <option key={school} value={school}>{school}</option>
                ))}
              </select>
            </div>

            {filteredSyncs.length === 0 ? (
              <div className="glass-panel p-8 text-center text-neutral-500 dark:text-neutral-400">
                No updates match these filters.
              </div>
            ) : (
              <>
                {filteredSyncs.slice(0, visibleCount).map((sync) => (
                  <section key={sync.date} className="glass-panel p-6 mb-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
                      <h2 className="text-xl font-bold text-black dark:text-white">{sync.date}</h2>
                      <span className="text-sm text-neutral-500 dark:text-neutral-400">
                        {sync.totals.added} added · {sync.totals.removed} removed · {sync.totals.changed} changed
                      </span>
                    </div>
                    <ul className="space-y-2.5">
                      {sync.changes.map((change) => (
                        <li key={change.code} className="text-sm">
                          <div className="flex flex-wrap items-baseline gap-2">
                            {change.type === "removed" ? (
                              <span className="font-mono font-semibold text-neutral-700 dark:text-neutral-300">{change.code}</span>
                            ) : (
                              <Link href={`/courses/${change.code}`} className="font-mono font-semibold text-indigo-500 hover:underline">
                                {change.code}
                              </Link>
                            )}
                            <span className="text-neutral-700 dark:text-neutral-300">{change.name}</span>
                            {change.school && (
                              <span className="px-2 py-0.5 rounded bg-black/5 dark:bg-white/10 text-xs text-neutral-600 dark:text-neutral-300">
                                {change.school}
                              </span>
                            )}
                            <span className={`ml-auto shrink-0 px-2 py-0.5 rounded text-xs font-semibold ${badgeClass(change.type)}`}>
                              {change.type}
                            </span>
                          </div>
                          {change.fields && (
                            <ul className="mt-1 ml-1 space-y-0.5 text-xs text-neutral-600 dark:text-neutral-400">
                              {Object.entries(change.fields).map(([field, fieldChange]) => (
                                <li key={field}>
                                  <span className="font-medium text-neutral-700 dark:text-neutral-300">
                                    {FIELD_LABELS[field] ?? field}:
                                  </span>{" "}
                                  {formatValue(fieldChange.from)} → {formatValue(fieldChange.to)}
                                </li>
                              ))}
                            </ul>
                          )}
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
                {visibleCount < filteredSyncs.length && (
                  <button
                    onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                    className="w-full rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-semibold py-3 text-sm"
                  >
                    Show more syncs ({filteredSyncs.length - visibleCount} remaining)
                  </button>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
