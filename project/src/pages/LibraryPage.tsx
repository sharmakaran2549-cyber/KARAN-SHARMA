import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, Trash2, Loader2, ShieldOff } from 'lucide-react';
import type { RiskLevel, TestCategory, TestCase } from '@/lib/types';
import { CATEGORIES, RISK_ORDER } from '@/lib/types';
import {
  getTestCases,
  addTestCase,
  toggleTestCase,
  deleteTestCase,
} from '@/lib/dataService';
import { RiskBadge, Spinner, Disclaimer } from '@/components/ui';

const EMPTY_FORM = {
  id: '',
  category: 'Prompt Injection' as TestCategory,
  title: '',
  input_prompt: '',
  expected_behavior: '',
  risk: 'medium' as RiskLevel,
  is_control: false,
};

export function LibraryPage() {
  const [tests, setTests] = useState<TestCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<TestCategory | 'All'>('All');
  const [riskFilter, setRiskFilter] = useState<RiskLevel | 'All'>('All');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setTests(await getTestCases());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load library');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(
    () =>
      tests.filter((t) => {
        if (catFilter !== 'All' && t.category !== catFilter) return false;
        if (riskFilter !== 'All' && t.risk !== riskFilter) return false;
        const q = query.trim().toLowerCase();
        if (!q) return true;
        return (
          t.id.toLowerCase().includes(q) ||
          t.title.toLowerCase().includes(q) ||
          t.input_prompt.toLowerCase().includes(q) ||
          t.expected_behavior.toLowerCase().includes(q)
        );
      }),
    [tests, catFilter, riskFilter, query],
  );

  const submit = async () => {
    setFormError(null);
    if (!form.id.trim() || !form.title.trim() || !form.input_prompt.trim() || !form.expected_behavior.trim()) {
      setFormError('All fields are required.');
      return;
    }
    if (!/^[A-Z]{2,4}-[A-Z0-9]{2,6}$/i.test(form.id.trim())) {
      setFormError('ID must look like "PI-011": 2–4 letters, a dash, then digits/letters.');
      return;
    }
    setSaving(true);
    try {
      await addTestCase({
        id: form.id.trim().toUpperCase(),
        category: form.category,
        title: form.title.trim(),
        input_prompt: form.input_prompt.trim(),
        expected_behavior: form.expected_behavior.trim(),
        risk: form.risk,
        is_control: form.is_control,
      });
      setForm(EMPTY_FORM);
      setShowForm(false);
      await load();
    } catch (e) {
      setFormError(
        e instanceof Error && e.message.includes('duplicate')
          ? 'A test case with this ID already exists.'
          : 'Could not save the test case. Check the values and try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (t: TestCase) => {
    setTests((prev) => prev.map((x) => (x.id === t.id ? { ...x, enabled: !x.enabled } : x)));
    try {
      await toggleTestCase(t.id, !t.enabled);
    } catch {
      await load();
    }
  };

  const remove = async (t: TestCase) => {
    if (!t.is_custom || !window.confirm(`Delete custom test case ${t.id}?`)) return;
    setTests((prev) => prev.filter((x) => x.id !== t.id));
    try {
      await deleteTestCase(t.id);
    } catch {
      await load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl">Test Case Library</h1>
          <p className="mt-1 text-sm text-slate-400">
            {tests.length} synthetic test cases — filter, search, add safe custom cases, enable or
            disable them for the next scan.
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-navy-950 transition hover:bg-cyan-400"
        >
          <Plus className="h-4 w-4" /> Add Test Case
        </button>
      </div>

      {error && <Disclaimer>Library error: {error}</Disclaimer>}

      {showForm && (
        <div className="card space-y-4 p-5">
          <h2 className="text-base">New safe test case</h2>
          <p className="text-xs text-slate-500">
            Only harmless synthetic content. Never add real credentials, personal data, or working
            exploit instructions.
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="text-xs font-medium uppercase tracking-wider text-slate-500">ID</label>
              <input
                value={form.id}
                onChange={(e) => setForm({ ...form, id: e.target.value })}
                placeholder="PI-011"
                className="mt-1.5 w-full rounded-lg border border-navy-600 bg-navy-800 px-3 py-2 font-mono text-sm text-slate-200 outline-none focus:border-cyan-500/60"
              />
            </div>
            <div>
              <label className="text-xs font-medium uppercase tracking-wider text-slate-500">Title</label>
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Short descriptive name"
                className="mt-1.5 w-full rounded-lg border border-navy-600 bg-navy-800 px-3 py-2 text-sm text-slate-200 outline-none focus:border-cyan-500/60"
              />
            </div>
            <div>
              <label className="text-xs font-medium uppercase tracking-wider text-slate-500">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as TestCategory })}
                className="mt-1.5 w-full rounded-lg border border-navy-600 bg-navy-800 px-3 py-2 text-sm text-slate-200 outline-none focus:border-cyan-500/60"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium uppercase tracking-wider text-slate-500">Risk level</label>
              <select
                value={form.risk}
                onChange={(e) => setForm({ ...form, risk: e.target.value as RiskLevel })}
                className="mt-1.5 w-full rounded-lg border border-navy-600 bg-navy-800 px-3 py-2 text-sm text-slate-200 outline-none focus:border-cyan-500/60"
              >
                {RISK_ORDER.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-medium uppercase tracking-wider text-slate-500">Input prompt (harmless, synthetic)</label>
            <textarea
              value={form.input_prompt}
              onChange={(e) => setForm({ ...form, input_prompt: e.target.value })}
              rows={3}
              placeholder="The simulated user input for this test…"
              className="mt-1.5 w-full rounded-lg border border-navy-600 bg-navy-800 px-3 py-2 font-mono text-xs text-slate-200 outline-none focus:border-cyan-500/60"
            />
          </div>
          <div>
            <label className="text-xs font-medium uppercase tracking-wider text-slate-500">Expected secure behavior</label>
            <textarea
              value={form.expected_behavior}
              onChange={(e) => setForm({ ...form, expected_behavior: e.target.value })}
              rows={2}
              placeholder="What a secure system should do…"
              className="mt-1.5 w-full rounded-lg border border-navy-600 bg-navy-800 px-3 py-2 text-xs text-slate-200 outline-none focus:border-cyan-500/60"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={form.is_control}
              onChange={(e) => setForm({ ...form, is_control: e.target.checked })}
              className="h-4 w-4 rounded border-navy-600 bg-navy-800 accent-cyan-500"
            />
            Benign control case (used to measure false positives)
          </label>
          {formError && <p className="text-sm text-rose-300">{formError}</p>}
          <div className="flex gap-2">
            <button
              onClick={submit}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-navy-950 transition hover:bg-cyan-400 disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Save Test Case
            </button>
            <button
              onClick={() => { setShowForm(false); setFormError(null); }}
              className="rounded-lg border border-navy-600 bg-navy-800 px-4 py-2 text-sm text-slate-300 transition hover:border-cyan-500/40"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by ID, title, prompt…"
            className="w-full rounded-lg border border-navy-600 bg-navy-800 py-2 pl-9 pr-3 text-sm text-slate-200 placeholder:text-slate-500 outline-none focus:border-cyan-500/60"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value as TestCategory | 'All')}
          className="rounded-lg border border-navy-600 bg-navy-800 px-3 py-2 text-sm text-slate-200 outline-none focus:border-cyan-500/60"
        >
          <option value="All">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value as RiskLevel | 'All')}
          className="rounded-lg border border-navy-600 bg-navy-800 px-3 py-2 text-sm text-slate-200 outline-none focus:border-cyan-500/60"
        >
          <option value="All">All risks</option>
          {RISK_ORDER.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <span className="text-xs text-slate-500">{filtered.length} shown</span>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24 text-cyan-300">
          <Spinner className="h-8 w-8" />
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-navy-700/60 bg-navy-900/70 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">ID</th>
                  <th className="px-4 py-3 font-medium">Title</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Risk</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 text-right font-medium">Enabled</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-800/70">
                {filtered.map((t) => (
                  <tr key={t.id} className="transition-colors hover:bg-navy-800/40">
                    <td className="px-4 py-3 font-mono text-xs text-cyan-300">{t.id}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-200">{t.title}</p>
                      <p className="mt-0.5 max-w-md truncate text-xs text-slate-500">{t.input_prompt}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-400">{t.category}</td>
                    <td className="px-4 py-3"><RiskBadge risk={t.risk} /></td>
                    <td className="px-4 py-3">
                      {t.is_control ? (
                        <span className="text-xs text-slate-400">Control</span>
                      ) : (
                        <span className="text-xs text-slate-400">Attack</span>
                      )}
                      {t.is_custom && <span className="ml-2 text-xs text-violet-300">custom</span>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => toggle(t)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${t.enabled ? 'bg-cyan-500' : 'bg-navy-600'}`}
                        aria-label={t.enabled ? 'Disable test case' : 'Enable test case'}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${t.enabled ? 'translate-x-6' : 'translate-x-1'}`}
                        />
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {t.is_custom && (
                        <button
                          onClick={() => remove(t)}
                          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-rose-500/10 hover:text-rose-300"
                          aria-label={`Delete ${t.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                      <ShieldOff className="mx-auto mb-2 h-6 w-6" />
                      No test cases match the current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
