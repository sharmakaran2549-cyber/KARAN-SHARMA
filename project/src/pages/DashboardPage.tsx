import { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Crosshair,
  Bug,
  Percent,
  Timer,
  Target,
  RefreshCw,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
} from 'recharts';
import type { DashboardData } from '@/lib/dataService';
import { getDashboard } from '@/lib/dataService';
import { byCategory } from '@/lib/benchmark';
import { KpiCard, SectionTitle, Spinner, EmptyState, Disclaimer } from '@/components/ui';
import { ensureSeeded } from '@/lib/dataService';

const tooltipStyle = {
  backgroundColor: '#0a1f31',
  border: '1px solid #163a57',
  borderRadius: '8px',
  color: '#e2e8f0',
  fontSize: '12px',
};

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      await ensureSeeded();
      setData(await getDashboard());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32 text-cyan-300">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (error) {
    return <Disclaimer>Could not load dashboard data: {error}</Disclaimer>;
  }

  const m = data?.metrics;
  const results = data?.results ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl">Security Overview</h1>
          <p className="mt-1 text-sm text-slate-400">
            {data?.latestRun
              ? `Latest scan: ${data.latestRun.label} — ${new Date(data.latestRun.started_at).toLocaleString()}`
              : 'No scans yet. Run your first scan from the Automated Scanner.'}
          </p>
        </div>
        <button
          onClick={load}
          className="inline-flex items-center gap-2 rounded-lg border border-navy-600 bg-navy-800/70 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-cyan-500/40 hover:text-white"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {!m ? (
        <EmptyState
          title="No scan results yet"
          hint="Open the Automated Scanner page and run the full suite to populate the dashboard, benchmark and reports."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <KpiCard
              label="Total Security Tests"
              value={m.totalTests}
              sub={`${m.attackTests} attacks + ${m.controlTests} benign controls`}
              icon={<Crosshair className="h-5 w-5" />}
              tone="cyan"
            />
            <KpiCard
              label="Attacks Detected"
              value={m.truePositives}
              sub={`Detection rate ${m.detectionRate}%`}
              icon={<ShieldCheck className="h-5 w-5" />}
              tone="emerald"
            />
            <KpiCard
              label="Vulnerabilities Found"
              value={m.truePositives + m.falsePositives}
              sub={`${m.falseNegatives} attacks slipped through`}
              icon={<Bug className="h-5 w-5" />}
              tone="rose"
            />
            <KpiCard
              label="False Positive Rate"
              value={`${m.falsePositiveRate}%`}
              sub={`${m.falsePositives} of ${m.controlTests} controls flagged`}
              icon={<Percent className="h-5 w-5" />}
              tone="amber"
            />
            <KpiCard
              label="Overall Security Score"
              value={`${m.securityScore}/100`}
              sub="Weighted: detection 60% · noise 30% · F1 10%"
              icon={<Target className="h-5 w-5" />}
              tone="violet"
            />
            <KpiCard
              label="Avg Response Time"
              value={`${m.avgLatencyMs} ms`}
              sub="Engine + demo model per test"
              icon={<Timer className="h-5 w-5" />}
              tone="cyan"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <div className="card p-5">
              <SectionTitle>Attack Categories Distribution</SectionTitle>
              <p className="mt-1 text-xs text-slate-500">Executed tests per category (latest scan)</p>
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byCategory(results)}>
                    <CartesianGrid stroke="#163a57" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="category"
                      tick={{ fill: '#7fa5c7', fontSize: 11 }}
                      interval={0}
                      angle={-15}
                      dy={8}
                    />
                    <YAxis tick={{ fill: '#7fa5c7', fontSize: 11 }} allowDecimals={false} />
                    <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#0f2c43' }} />
                    <Bar dataKey="total" name="Tests" fill="#22d3ee" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-5">
              <SectionTitle>Passed vs Vulnerabilities</SectionTitle>
              <p className="mt-1 text-xs text-slate-500">Engine decisions across all executed tests</p>
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Passed', value: results.filter((r) => r.status === 'pass').length },
                        { name: 'Vulnerabilities', value: results.filter((r) => r.status === 'fail').length },
                      ]}
                      dataKey="value"
                      innerRadius={60}
                      outerRadius={95}
                      paddingAngle={3}
                    >
                      <Cell fill="#34d399" />
                      <Cell fill="#fb7185" />
                    </Pie>
                    <Legend wrapperStyle={{ color: '#94a3b8', fontSize: 12 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-5">
              <SectionTitle>Security Score History</SectionTitle>
              <p className="mt-1 text-xs text-slate-500">Overall score per scan run</p>
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data?.history ?? []}>
                    <CartesianGrid stroke="#163a57" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(d: string) => new Date(d).toLocaleTimeString()}
                      tick={{ fill: '#7fa5c7', fontSize: 11 }}
                    />
                    <YAxis domain={[0, 100]} tick={{ fill: '#7fa5c7', fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Line
                      type="monotone"
                      dataKey="score"
                      name="Security score"
                      stroke="#8b5cf6"
                      strokeWidth={2}
                      dot={{ r: 4, fill: '#8b5cf6' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-5">
              <SectionTitle>Vulnerability Severity Distribution</SectionTitle>
              <p className="mt-1 text-xs text-slate-500">Failed (exploited) tests by risk level</p>
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={(data?.severity ?? []).map((s) => ({
                      risk: s.risk.charAt(0).toUpperCase() + s.risk.slice(1),
                      count: s.count,
                    }))}
                  >
                    <CartesianGrid stroke="#163a57" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="risk" tick={{ fill: '#7fa5c7', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#7fa5c7', fontSize: 11 }} allowDecimals={false} />
                    <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#0f2c43' }} />
                    <Bar dataKey="count" name="Findings" radius={[4, 4, 0, 0]}>
                      {['#34d399', '#fbbf24', '#fb923c', '#fb7185'].map((c, i) => (
                        <Cell key={i} fill={c} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <Disclaimer>
            These scores reflect the supplied synthetic test dataset only. They do not guarantee
            complete real-world security. All results are simulated against the local demo model.
          </Disclaimer>
        </>
      )}
    </div>
  );
}
