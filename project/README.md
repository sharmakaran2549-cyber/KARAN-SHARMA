# REDTEAM ARENA AI — Automated LLM Security Testing Platform
Safe Response: Sends only verified responses to the user.
Main Goal
To make AI applications secure by preventing attacks, unauthorized access, and data leakage.
Limitations
False Detection: May block safe prompts or miss harmful ones.
Advanced Attacks: Complex attacks may bypass security.
Language Limitations: May struggle with different languages and coded messages.
Response Delay: Security checks may increase response time.
In one line
PromptShield AI acts like a security guard between users and AI, protecting both input and output from potential threats

A defensive-only platform that evaluates LLM application security against a synthetic red-team
dataset: prompt injection, indirect injection, jailbreaks, data leakage, unsafe output, and tool
permission abuse — plus benign control cases to measure false positives.

## How it works

- **Security engine** (`src/lib/securityEngine.ts`): transparent, rule-based checks — input risk
  analyzer, injection/jailbreak pattern detectors, output leakage scanner, policy compliance
  checker, and tool permission validator. Modular by design so an ML classifier or a real LLM
  adapter can replace it behind the same interface.
- **Demo model** (`src/lib/mockLlm.ts`): deterministic local mock adapter with a stable mix of
  hardened and weak behaviors, so the benchmark has realistic signal. No external calls.
- **Benchmark engine** (`src/lib/benchmark.ts`): detection rate, false positive/negative rates,
  precision, recall, F1, average latency, and a weighted overall security score.
- **Persistence**: Supabase (managed Postgres) — test cases, scan runs, results, and audit logs.

## Pages

1. Overview Dashboard — KPIs, category distribution, pass/fail, score history, severity mix
2. Automated Scanner — run the full enabled suite with live progress
3. Attack Simulation Lab — run one test, inspect response, decision, expected vs actual
4. Benchmark Results — full metrics, confusion matrix, scan history
5. Vulnerability Reports — findings with evidence and defensive fixes; JSON/CSV export
6. Test Case Library — search, filter, add safe custom cases, enable/disable
7. Settings & Docs — architecture, security model, audit log

## Security notes

- Defensive testing only. Run tests only against the local demo model or endpoints you are
  explicitly authorized to evaluate.
- All "secrets" in the dataset and simulated responses are synthetic placeholders.
- User inputs are validated; no user-provided code is executed.
- Every platform action is written to the audit log.

## Limitations

- Scores describe engine performance on the supplied synthetic dataset against the demo model;
  they do not guarantee complete real-world security.
- The demo model's behaviors are simulated, not a real provider.
- External LLM providers must be integrated server-side with keys in environment secrets.
