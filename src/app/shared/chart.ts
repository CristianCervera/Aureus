import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, afterNextRender, effect, input, viewChild } from '@angular/core';
import {
  ArcElement, BarController, BarElement, CategoryScale, Chart, DoughnutController, Filler, LineController, LineElement,
  LinearScale, PointElement, Tooltip, type ChartConfiguration,
} from 'chart.js';

Chart.register(
  ArcElement, BarController, BarElement, CategoryScale, DoughnutController, Filler, LineController, LineElement, LinearScale,
  PointElement, Tooltip,
);
Chart.defaults.color = 'rgba(222,228,255,0.55)';
Chart.defaults.font.family = getComputedStyle(document.documentElement).getPropertyValue('--font') || 'system-ui';
Chart.defaults.font.size = 11;
Chart.defaults.borderColor = 'rgba(255,255,255,0.06)';
Object.assign(Chart.defaults.plugins.tooltip, {
  backgroundColor: 'rgba(14,18,36,0.92)',
  borderColor: 'rgba(255,255,255,0.14)',
  borderWidth: 1,
  padding: 12,
  cornerRadius: 12,
  titleColor: '#f4f6ff',
  bodyColor: 'rgba(232,236,255,0.85)',
  displayColors: true,
  boxPadding: 4,
  usePointStyle: true,
});

/** Thin wrapper around Chart.js reacting to a config signal. */
@Component({
  selector: 'app-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<canvas #canvas role="img" [attr.aria-label]="label()"></canvas>`,
  styles: `:host { display: block; position: relative; width: 100%; } :host(.fill) { flex: 1 1 auto; min-height: 240px; } canvas { display: block; }`,
  host: {
    '[style.height.px]': "height() === 'fill' ? null : height()",
    '[class.fill]': "height() === 'fill'",
  },
})
export class ChartComponent implements OnDestroy {
  readonly config = input.required<ChartConfiguration>();
  /** Pixel height, or 'fill' to take the remaining height of a flex column parent. */
  readonly height = input<number | 'fill'>(260);
  readonly label = input('');
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private chart?: Chart;
  private ready = false;

  constructor() {
    afterNextRender(() => {
      this.ready = true;
      this.render(this.config());
    });
    effect(() => {
      const cfg = this.config();
      if (this.ready) this.render(cfg);
    });
  }

  private render(cfg: ChartConfiguration) {
    if (this.chart && (this.chart.config as { type?: string }).type === cfg.type) {
      this.chart.data = cfg.data;
      if (cfg.options) this.chart.options = cfg.options;
      this.chart.update();
      return;
    }
    this.chart?.destroy();
    this.chart = new Chart(this.canvas().nativeElement, {
      ...cfg,
      options: { responsive: true, maintainAspectRatio: false, ...cfg.options },
    } as ChartConfiguration);
  }

  ngOnDestroy() {
    this.chart?.destroy();
  }
}
