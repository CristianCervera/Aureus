import { HttpEventType } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { lastValueFrom, tap } from 'rxjs';
import { Api } from '../core/api.service';
import { errorCode } from '../core/auth.service';
import { DatePipe } from '../core/format';
import { I18n } from '../core/i18n/i18n.service';
import { TranslatePipe } from '../core/i18n/translate.pipe';
import type { ImportResult } from '../core/models';
import { Icon } from './icon';

interface Job {
  id: number;
  name: string;
  progress: number;
  state: 'uploading' | 'processing' | 'done' | 'error';
  result?: ImportResult;
  error?: string;
}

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
          <li class="job" [class]="j.state">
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
                @case ('error') { <div class="meta err">{{ j.error }}</div> }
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
    .meta.err { color: #ffb3bd; }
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

  private async handle(files: File[]) {
    for (const file of files.slice(0, 12)) {
      const id = ++this.seq;
      this.jobs.update((l) => [{ id, name: file.name, progress: 2, state: 'uploading' }, ...l]);
      if (file.size > 10 * 1024 * 1024) {
        this.patch(id, { state: 'error', error: this.i18n.error('FILE_TOO_LARGE') });
        continue;
      }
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
        this.patch(id, { state: 'error', error: this.i18n.error(errorCode(err)) });
      }
    }
  }
}
