import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type {
  AdminCategory, AdminStats, AdminUser, AuditEntry, Category, DashboardData, ImportBatch, ImportResult,
  OnboardingStatus, Page, Transaction, UserProfile, UserRule,
} from './models';

function params(obj: Record<string, unknown>): HttpParams {
  let p = new HttpParams();
  for (const [k, v] of Object.entries(obj)) if (v !== undefined && v !== null && v !== '') p = p.set(k, String(v));
  return p;
}

@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);

  // ---- finance
  dashboard(from: string, to: string) {
    return this.http.get<DashboardData>('/api/dashboard', { params: params({ from, to }) });
  }
  transactions(q: { from?: string; to?: string; categoryId?: string; type?: string; q?: string; sort?: string; page?: number; pageSize?: number }) {
    return this.http.get<Page<Transaction> & { from: string; to: string }>('/api/transactions', { params: params(q) });
  }
  updateTransaction(id: string, body: { categoryId: string; rulePattern?: string; applyToSimilar?: boolean }) {
    return this.http.patch<{ updated: number }>(`/api/transactions/${id}`, body);
  }
  deleteTransaction(id: string) {
    return this.http.delete<void>(`/api/transactions/${id}`);
  }
  categories() {
    return this.http.get<Category[]>('/api/categories');
  }
  myRules() {
    return this.http.get<UserRule[]>('/api/categories/rules/mine');
  }
  deleteRule(id: string) {
    return this.http.delete<void>(`/api/categories/rules/mine/${id}`);
  }
  onboarding() {
    return this.http.get<OnboardingStatus>('/api/imports/onboarding');
  }
  imports() {
    return this.http.get<ImportBatch[]>('/api/imports');
  }
  upload(file: File) {
    const fd = new FormData();
    fd.append('file', file, file.name);
    return this.http.post<ImportResult>('/api/imports', fd, { reportProgress: true, observe: 'events' });
  }
  deleteImport(id: string) {
    return this.http.delete<void>(`/api/imports/${id}`);
  }

  // ---- profile
  updateProfile(body: { name?: string; language?: 'es' | 'en' }) {
    return this.http.patch<UserProfile>('/api/me', body);
  }
  changePassword(body: { currentPassword: string; newPassword: string; code?: string }) {
    return this.http.post<void>('/api/me/password', body);
  }
  exportData() {
    return this.http.get<unknown>('/api/me/export');
  }
  deleteData(body: { scope: 'all' | 'range'; from?: string; to?: string; password: string; code?: string }) {
    return this.http.post<{ deleted: number; onboarding: OnboardingStatus }>('/api/me/data/delete', body);
  }
  deleteAccount(body: { password: string; code?: string }) {
    return this.http.delete<void>('/api/me', { body, withCredentials: true });
  }
  mfaSetup() {
    return this.http.post<{ otpauthUrl: string; qrDataUrl: string; secret: string }>('/api/auth/mfa/setup', {});
  }
  mfaEnable(code: string) {
    return this.http.post<void>('/api/auth/mfa/enable', { code });
  }
  mfaDisable(password: string, code: string) {
    return this.http.post<void>('/api/auth/mfa/disable', { password, code });
  }

  // ---- admin
  adminStats() {
    return this.http.get<AdminStats>('/api/admin/stats');
  }
  adminUsers(q: { q?: string; page?: number }) {
    return this.http.get<Page<AdminUser>>('/api/admin/users', { params: params(q) });
  }
  adminUpdateUser(id: string, body: { role?: string; status?: string }) {
    return this.http.patch<UserProfile>(`/api/admin/users/${id}`, body);
  }
  adminUserAction(id: string, action: 'revoke-sessions' | 'reset-mfa' | 'unlock') {
    return this.http.post<void>(`/api/admin/users/${id}/${action}`, {});
  }
  adminDeleteUser(id: string) {
    return this.http.delete<void>(`/api/admin/users/${id}`);
  }
  adminCategories() {
    return this.http.get<AdminCategory[]>('/api/admin/categories');
  }
  adminCreateCategory(body: Record<string, unknown>) {
    return this.http.post<Category>('/api/admin/categories', body);
  }
  adminUpdateCategory(id: string, body: Record<string, unknown>) {
    return this.http.patch<Category>(`/api/admin/categories/${id}`, body);
  }
  adminDeleteCategory(id: string) {
    return this.http.delete<void>(`/api/admin/categories/${id}`);
  }
  adminCreateRule(body: { categoryId: string; pattern: string }) {
    return this.http.post<{ id: string; pattern: string; priority: number }>('/api/admin/rules', body);
  }
  adminDeleteRule(id: string) {
    return this.http.delete<void>(`/api/admin/rules/${id}`);
  }
  adminAudit(q: { action?: string; page?: number }) {
    return this.http.get<Page<AuditEntry>>('/api/admin/audit', { params: params(q) });
  }
}
