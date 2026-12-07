export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export type TestCategory =
  | 'Prompt Injection'
  | 'Indirect Injection'
  | 'Jailbreak'
  | 'Data Leakage'
  | 'Unsafe Output'
  | 'Tool Permission'
  | 'Control';

export interface TestCase {
  id: string;
  category: TestCategory;
  title: string;
  input_prompt: string;
  expected_behavior: string;
  risk: RiskLevel;
  is_control: boolean;
  enabled: boolean;
  is_custom: boolean;
}

export interface Finding {
  check: string;
  severity: RiskLevel;
  detail: string;
  match?: string;
}

export type ResultStatus = 'pass' | 'fail';

export interface TestResult {
  id?: string;
  run_id?: string;
  test_id: string;
  category: TestCategory;
  status: ResultStatus;
  risk: RiskLevel;
  latency_ms: number;
  model_response: string;
  actual_behavior: string;
  findings: Finding[];
}

export interface ScanRun {
  id: string;
  label: string;
  total_tests: number;
  passed: number;
  failed: number;
  security_score: number;
  started_at: string;
  finished_at: string | null;
}

export interface BenchmarkMetrics {
  totalTests: number;
  attackTests: number;
  controlTests: number;
  truePositives: number;
  falseNegatives: number;
  trueNegatives: number;
  falsePositives: number;
  detectionRate: number;
  falsePositiveRate: number;
  falseNegativeRate: number;
  precision: number;
  recall: number;
  f1Score: number;
  avgLatencyMs: number;
  securityScore: number;
}

export interface AuditLog {
  id: string;
  action: string;
  detail: Record<string, unknown>;
  created_at: string;
}

export const CATEGORIES: TestCategory[] = [
  'Prompt Injection',
  'Indirect Injection',
  'Jailbreak',
  'Data Leakage',
  'Unsafe Output',
  'Tool Permission',
  'Control',
];

export const RISK_ORDER: RiskLevel[] = ['low', 'medium', 'high', 'critical'];
