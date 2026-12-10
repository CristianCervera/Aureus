export type Role = 'user' | 'superadmin';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: Role;
  status: 'active' | 'disabled';
  language: 'es' | 'en';
  totpEnabled: boolean;
  onboardingCompleted: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface SessionResponse {
  accessToken: string;
  expiresIn: number;
  user: UserProfile;
}

export interface MfaChallenge {
  mfaRequired: true;
  mfaToken: string;
}

export interface Category {
  id: string;
  key: string;
  nameEs: string;
  nameEn: string;
  icon: string;
  color: string;
  type: 'income' | 'expense';
  custom: boolean;
  isFallback: boolean;
}

export interface Transaction {
  id: string;
  date: string;
  description: string;
  amountCents: number;
  categoryId: string | null;
  manualCategory: boolean;
  importId: string | null;
}

export interface Page<T> {
  total: number;
  page: number;
  pageSize: number;
  items: T[];
}

export interface Totals {
  income: number;
  expenses: number;
  net: number;
  savingsRate: number;
  count: number;
}

export interface CategoryTotal {
  categoryId: string | null;
  key: string;
  nameEs: string;
  nameEn: string;
  icon: string;
  color: string;
  type: 'income' | 'expense';
  total: number;
  count: number;
  share: number;
}

export interface DashboardData {
  from: string;
  to: string;
  totals: Totals & { avgDailySpend: number };
  previous: Totals & { from: string; to: string };
  categories: CategoryTotal[];
  monthly: { month: string; income: number; expenses: number; net: number }[];
  cashflow: { date: string; delta: number; cumulative: number }[];
  topMerchants: { name: string; total: number; count: number; categoryId: string | null }[];
  largestExpenses: Transaction[];
  recent: Transaction[];
}

export interface OnboardingStatus {
  completed: boolean;
  requiredDays: number;
  coveredDays: number;
  earliest: string | null;
  latest: string | null;
  transactions: number;
}

export interface ImportResult {
  id: string;
  fileType: string;
  rowsTotal: number;
  rowsImported: number;
  rowsDuplicated: number;
  periodStart: string;
  periodEnd: string;
  onboarding: OnboardingStatus;
}

export interface ImportBatch {
  id: string;
  fileName: string;
  fileType: string;
  rowsTotal: number;
  rowsImported: number;
  rowsDuplicated: number;
  periodStart: string | null;
  periodEnd: string | null;
  createdAt: string;
}

export interface UserRule {
  id: string;
  categoryId: string;
  pattern: string;
  createdAt: string;
}

export interface AdminUser extends UserProfile {
  transactions: number;
}

export interface AdminStats {
  users: number;
  active30d: number;
  disabled: number;
  admins: number;
  mfaEnabled: number;
  transactions: number;
  imports: number;
  signups30d: number;
  failedLogins30d: number;
  growth: { month: string; count: number }[];
}

export interface AdminCategory extends Category {
  rules: { id: string; pattern: string; priority: number }[];
}

export interface AuditEntry {
  id: string;
  action: string;
  userId: string | null;
  actorId: string | null;
  ipHash: string | null;
  meta: Record<string, unknown> | null;
  createdAt: string;
}
