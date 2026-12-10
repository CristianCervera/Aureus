import { HttpEventType } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { lastValueFrom, tap } from 'rxjs';
import { Api } from '../core/api.service';
import { errorCode, errorDetail, errorRef } from '../core/auth.service';
import { DatePipe } from '../core/format';
import { I18n } from '../core/i18n/i18n.service';
import { TranslatePipe } from '../core/i18n/translate.pipe';
import type { ImportResult } from '../core/models';
import { Icon } from './icon';

interface Job {
  id: number;
  /** name + size: the same file picked again (iOS gives a fresh lastModified every time). */
  key: string;
  file: File;
  name: string;
  progress: number;
  state: 'uploading' | 'processing' | 'done' | 'error';
  result?: ImportResult;
  code?: string;
  error?: string;
  ref?: string;
  detail?: string;
  /** Re-picked after failing for a reason that retrying will not fix. */
  repeated?: boolean;
}

/** Failures that may go away on their own: only these offer "Retry". */
const TRANSIENT = new Set(['NETWORK', 'SERVER_UNAVAILABLE', 'INTERNAL_ERROR', 'TOO_MANY_REQUESTS', 'UPLOAD_INCOMPLETE', 'BAD_REQUEST']);

const ACCEPT = '.pdf,.xlsx,.xls,.csv,application/pdf,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

@Component({
  selector: 'app-dropzone',
  imports: [Icon, TranslatePipe, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label
      class="zone"
      [class.over]="over()"
      (dragover)="$event.preventDefault(); over.set(true)"
      (dragleave)="over.set(false)"
      (drop)="onDrop($event)"
    >
      <input type="file" class="sr-only" [accept]="accept" multiple (change)="onPick($event)" />
      <span class="orb"><app-icon name="cloud-upload" [size]="30" [stroke]="1.6" /></span>
      <strong>{{ 'upload.drop' | t }}</strong>
      <span class="muted">{{ 'upload.or' | t }} <u>{{ 'upload.browse' | t }}</u></span>
      <span class="formats">
        <span class="chip"><app-icon name="file-text" [size]="13" /> PDF</span>
        <span class="chip"><app-icon name="file-spreadsheet" [size]="13" /> Excel</span>
        <span class="chip"><app-icon name="file-spreadsheet" [size]="13" /> CSV</span>
      </span>
      <span class="muted small">{{ 'upload.formats' | t }}</span>
    </label>

    @if (jobs().length) {
      <ul class="jobs">
        @for (j of jobs(); track j.id) {
          <li class="job" [class]="j.state" [attr.data-job]="j.id">
            <app-icon [name]="j.state === 'error' ? 'alert' : j.state === 'done' ? 'circle-check' : 'refresh'" [size]="18" [class.spin]="j.state === 'uploading' || j.state === 'processing'" />
            <div class="grow">
              <div class="name">{{ j.name }}</div>
              @switch (j.state) {
                @case ('done') {
                  <div class="meta">
                    {{ 'upload.success' | t: { imported: j.result!.rowsImported } }}
                    @if (j.result!.rowsDuplicated) { · {{ 'upload.duplicates' | t: { n: j.result!.rowsDuplicated } }} }
                    · {{ j.result!.periodStart | fdate: 'short' }} → {{ j.result!.periodEnd | fdate: 'short' }}
                  </div>
                }
                @case ('error') {
                  <div class="meta err">{{ j.error }}</div>
                  @if (j.repeated) { <div class="meta warn">{{ 'upload.alreadyTried' | t }}</div> }
                  @if (hint(j.code); as h) { <div class="meta hint">{{ h }}</div> }
                  @if (j.detail) { <div class="meta ref">{{ 'upload.detail' | t: { detail: j.detail } }}</div> }
                  @if (j.ref) { <div class="meta ref">{{ 'upload.ref' | t: { ref: j.ref } }}</div> }
                  @if (transient(j.code)) {
                    <button type="button" class="btn btn-sm retry" (click)="retry(j)"><app-icon name="rotate-ccw" [size]="14" /> {{ 'upload.retry' | t }}</button>
                  }
                }
                @default {
                  <div class="meta">{{ 'upload.uploading' | t }}</div>
                  <div class="progress"><span [style.width.%]="j.progress" style="background: linear-gradient(90deg, var(--cyan), var(--violet))"></span></div>
                }
              }
            </div>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    .zone {
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; text-align: center;
      padding: 34px 20px; border-radius: 24px; cursor: pointer; position: relative;
      border: 1.5px dashed rgba(255,255,255,.2); background: rgba(255,255,255,.025);
      transition: all .3s var(--ease);
    }
    .zone:hover, .zone.over { border-color: rgba(246,200,110,.7); background: rgba(246,200,110,.06); transform: translateY(-2px); }
    .zone:focus-within { outline: 2px solid var(--cyan); outline-offset: 3px; }
    .orb {
      display: grid; place-items: center; width: 68px; height: 68px; border-radius: 50%; margin-bottom: 6px; color: var(--gold-2);
      background: radial-gradient(circle at 30% 25%, rgba(255,255,255,.25), rgba(246,200,110,.12) 45%, rgba(246,200,110,.02));
      border: 1px solid rgba(255,255,255,.18); box-shadow: 0 10px 40px -10px rgba(246,200,110,.55), inset 0 1px 0 rgba(255,255,255,.35);
    }
    strong { font-size: 16px; }
    u { color: var(--gold-2); text-underline-offset: 3px; }
    .formats { display: flex; gap: 6px; margin: 6px 0 2px; flex-wrap: wrap; justify-content: center; }
    .small { font-size: 12px; }
    .jobs { list-style: none; padding: 0; margin: 16px 0 0; display: flex; flex-direction: column; gap: 8px; }
    .job { display: flex; gap: 12px; align-items: flex-start; padding: 12px 14px; border-radius: 16px; background: rgba(255,255,255,.04); border: 1px solid var(--line); animation: rise .4s var(--ease); }
    .job.done app-icon { color: var(--green); }
    .job.error app-icon { color: var(--red); }
    .grow { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
    .name { font-weight: 600; font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .meta { font-size: 12.5px; color: var(--ink-3); }
    .meta.err { color: #ffb3bd; font-weight: 600; }
    .meta.warn { color: #ffe4bb; }
    .meta.hint { color: var(--ink-2); line-height: 1.45; }
    .meta.ref { font-family: var(--mono); font-size: 12px; user-select: all; }
    .retry { align-self: flex-start; margin-top: 2px; }
    .job.again { animation: shake .45s var(--ease); }
    @keyframes shake { 20%, 60% { transform: translateX(-5px); } 40%, 80% { transform: translateX(5px); } }
    .spin { animation: spin 1s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
  `,
})
export class Dropzone {
  private readonly api = inject(Api);
  private readonly i18n = inject(I18n);
  readonly imported = output<ImportResult>();
  protected readonly accept = ACCEPT;
  protected readonly over = signal(false);
  protected readonly jobs = signal<Job[]>([]);
  private seq = 0;

  onDrop(e: DragEvent) {
    e.preventDefault();
    this.over.set(false);
    void this.handle(Array.from(e.dataTransfer?.files ?? []));
  }

  onPick(e: Event) {
    const input = e.target as HTMLInputElement;
    void this.handle(Array.from(input.files ?? []));
    input.value = '';
  }

  private patch(id: number, p: Partial<Job>) {
    this.jobs.update((l) => l.map((j) => (j.id === id ? { ...j, ...p } : j)));
  }

  protected hint(code?: string): string | null {
    if (!code) return null;
    const key = `upload.hint.${code}`;
    const text = this.i18n.t(key);
    return text === key ? null : text;
  }

  protected transient(code?: string): boolean {
    return !!code && (TRANSIENT.has(code) || code.startsWith('HTTP_'));
  }

  protected retry(job: Job) {
    this.patch(job.id, { state: 'uploading', progress: 2, code: undefined, error: undefined, ref: undefined, detail: undefined, repeated: false });
    void this.upload(job.id, job.file);
  }

  private async handle(files: File[]) {
    for (const file of files.slice(0, 12)) {
      const key = `${file.name}|${file.size}`;
      const previous = this.jobs().find((j) => j.key === key);
      if (previous && previous.state !== 'done') {
        if (previous.state === 'error' && this.transient(previous.code)) {
          this.retry(previous);
        } else {
          // Same file, same outcome: don't send it again, point at the existing explanation.
          this.patch(previous.id, { repeated: previous.state === 'error' });
          this.flash(previous.id);
        }
        continue;
      }
      const id = ++this.seq;
      this.jobs.update((l) => [{ id, key, file, name: file.name, progress: 2, state: 'uploading' }, ...l]);
      if (file.size > 10 * 1024 * 1024) {
        this.fail(id, 'FILE_TOO_LARGE');
        continue;
      }
      await this.upload(id, file);
    }
  }

  private async upload(id: number, file: File) {
    try {
      const res = await lastValueFrom(
        this.api.upload(file).pipe(
          tap((ev) => {
            if (ev.type === HttpEventType.UploadProgress && ev.total) {
              const pct = Math.round((ev.loaded / ev.total) * 85);
              this.patch(id, { progress: pct, state: pct >= 85 ? 'processing' : 'uploading' });
            }
          }),
        ),
      );
      if (res.type === HttpEventType.Response && res.body) {
        this.patch(id, { state: 'done', progress: 100, result: res.body });
        this.imported.emit(res.body);
      }
    } catch (err) {
      this.fail(id, errorCode(err) || 'FILE_UNREADABLE', errorRef(err), errorDetail(err));
    }
  }

  private fail(id: number, code: string, ref?: string, detail?: string) {
    // Any HTTP_<status> without a known code is worth a retry and must show what the server said.
    this.patch(id, { state: 'error', code, error: this.i18n.error(code), ref, detail });
  }

  /** Moves a job to the top and shakes it, so the user sees which earlier attempt it is. */
  private flash(id: number) {
    this.jobs.update((l) => [...l.filter((j) => j.id === id), ...l.filter((j) => j.id !== id)]);
    const el = document.querySelector(`[data-job="${id}"]`);
    el?.classList.remove('again');
    void (el as HTMLElement | null)?.offsetWidth; // restart the animation
    el?.classList.add('again');
  }
}
