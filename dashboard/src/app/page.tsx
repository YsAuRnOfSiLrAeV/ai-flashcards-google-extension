import Link from 'next/link';
import { fetchUsageLast7Days } from '@/lib/analytics';

export default async function Home() {
  const usage = await fetchUsageLast7Days();
  const totalRequests = usage.reduce((sum, item) => sum + item.count, 0);
  const avgLatency = Math.round(
    usage.reduce((sum, item) => sum + (item.avg_latency_ms ?? 0), 0) /
      (usage.length || 1),
  );
  const lastErrorRate = Math.round(
    ((usage.at(-1)?.error_rate ?? 0) * 100 + Number.EPSILON) * 10,
  ) / 10;
  const maxCount = usage.reduce((max, point) => Math.max(max, point.count), 1);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-50">
      <section className="mx-auto flex w.full max-w-6xl flex-col gap-10 px-6 py-16">
        <header className="space-y-4">
          <p className="text-sm uppercase tracking-[0.2em] text-cyan-300">
            FluentFlash • Control Center
          </p>
          <h1 className="text-4xl font-semibold text-white">
            Analytics, payments, and AI core health
          </h1>
          <p className="text-slate-300">
            Live monitoring of OpenRouter calls, Gumroad license checks, and Chrome extension metrics.
          </p>
        </header>

        <section className="grid gap-4 md:grid-cols-3">
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
            <p className="text-sm text-slate-400">Requests in 7 days</p>
            <h3 className="text-3xl font-semibold text-white">{totalRequests}</h3>
            <p className="text-xs text-slate-500">
              Includes both Free and Pro usage.
            </p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
            <p className="text-sm text-slate-400">Average latency</p>
            <h3 className="text-3xl font-semibold text-white">{avgLatency} ms</h3>
            <p className="text-xs text-slate-500">
              Measured from popup click to OpenRouter response.
            </p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
            <p className="text-sm text-slate-400">Errors last day</p>
            <h3 className="text-3xl font-semibold text-white">{lastErrorRate}%</h3>
            <p className="text-xs text-slate-500">
              Share of generate endpoint responses returning 500/429.
            </p>
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">
                Trend
              </p>
              <h2 className="text-2xl font-semibold">Usage over the last 7 days</h2>
            </div>
            <span className="text-sm text-slate-400">data from Postgres</span>
          </div>
          <div className="mt-6 flex h-48 items-end gap-4">
            {usage.length === 0 && (
              <p className="text-sm text-slate-400">No data yet</p>
            )}
            {usage.map((point) => (
              <div
                key={point.bucket}
                className="flex flex-1 flex-col items-center gap-2"
              >
                <div
                  className="w-full rounded-t-xl bg-cyan-500/70"
                  style={{ height: `${(point.count / maxCount) * 100}%` }}
                >
                  <span className="sr-only">{point.count}</span>
                </div>
                <p className="text-xs text-slate-400">{point.bucket}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 grid gap-3 text-sm text-slate-300">
            {usage.map((point) => (
              <div
                key={`${point.bucket}-row`}
                className="flex items-center justify-between rounded-2xl border border-white/10 px-4 py-2"
              >
                <span>{point.bucket}</span>
                <span className="text-slate-400">
                  {point.count} • {Math.round(point.error_rate * 100)}% errors •{' '}
                  {Math.round(point.avg_latency_ms ?? 0)} ms
                </span>
              </div>
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}
