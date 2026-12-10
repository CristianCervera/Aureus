import { ChangeDetectionStrategy, Component, ElementRef, Renderer2, effect, inject, input } from '@angular/core';
import {
  Activity, ArrowDown, ArrowDownLeft, ArrowUp, ArrowUpRight, Ban, Banknote, Briefcase, Bus, Calendar, Check, ChevronDown,
  ChevronLeft, ChevronRight, CircleCheck, CircleDashed, CirclePlus, CloudUpload, Download, Eye, EyeOff, FileSpreadsheet, FileText,
  Fingerprint, Fuel, Gauge, Globe, GraduationCap, HeartPulse, House, KeyRound, Landmark, LayoutDashboard, List, Lock, LogOut, Menu,
  Percent, PiggyBank, Plane, Plus, Receipt, RefreshCw, Repeat, RotateCcw, ScrollText, Search, Settings, Shield, ShieldCheck,
  ShoppingBag, ShoppingCart, Smartphone, Sparkles, Store, Tag, Trash2, TrendingDown, TrendingUp, TriangleAlert, Unlock, Upload, User,
  UserCog, Users, Utensils, Wallet, Wifi, X, Zap, type IconNode,
} from 'lucide';

const ICONS: Record<string, IconNode> = {
  activity: Activity, 'arrow-down': ArrowDown, 'arrow-down-left': ArrowDownLeft, 'arrow-up': ArrowUp, 'arrow-up-right': ArrowUpRight,
  ban: Ban, banknote: Banknote, briefcase: Briefcase, bus: Bus, calendar: Calendar, check: Check, 'chevron-down': ChevronDown,
  'chevron-left': ChevronLeft, 'chevron-right': ChevronRight, 'circle-check': CircleCheck, 'circle-dashed': CircleDashed,
  'plus-circle': CirclePlus, 'cloud-upload': CloudUpload, download: Download, eye: Eye, 'eye-off': EyeOff,
  'file-spreadsheet': FileSpreadsheet, 'file-text': FileText, fingerprint: Fingerprint, fuel: Fuel, gauge: Gauge, globe: Globe,
  'graduation-cap': GraduationCap, 'heart-pulse': HeartPulse, home: House, key: KeyRound, landmark: Landmark,
  dashboard: LayoutDashboard, list: List, lock: Lock, 'log-out': LogOut, menu: Menu, percent: Percent, 'piggy-bank': PiggyBank,
  plane: Plane, plus: Plus, receipt: Receipt, refresh: RefreshCw, repeat: Repeat, 'rotate-ccw': RotateCcw, scroll: ScrollText,
  search: Search, settings: Settings, shield: Shield, 'shield-check': ShieldCheck, 'shopping-bag': ShoppingBag,
  'shopping-cart': ShoppingCart, smartphone: Smartphone, sparkles: Sparkles, store: Store, tag: Tag, trash: Trash2,
  'trending-down': TrendingDown, 'trending-up': TrendingUp, alert: TriangleAlert, unlock: Unlock, upload: Upload, user: User,
  'user-cog': UserCog, users: Users, utensils: Utensils, wallet: Wallet, wifi: Wifi, x: X, zap: Zap,
};

export const ICON_NAMES = Object.keys(ICONS);
const SVG_NS = 'http://www.w3.org/2000/svg';

/** Renders a Lucide icon as inline SVG using DOM APIs (no innerHTML). */
@Component({
  selector: 'app-icon',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', style: 'display:inline-flex;line-height:0;flex:none' },
})
export class Icon {
  readonly name = input.required<string>();
  readonly size = input<number>(18);
  readonly stroke = input<number>(1.9);

  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly r = inject(Renderer2);

  constructor() {
    effect(() => {
      const host = this.el.nativeElement as HTMLElement;
      host.replaceChildren();
      const svg = this.r.createElement('svg', 'svg') as SVGElement;
      const attrs: Record<string, string> = {
        xmlns: SVG_NS, width: String(this.size()), height: String(this.size()), viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', 'stroke-width': String(this.stroke()), 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      };
      for (const [k, v] of Object.entries(attrs)) this.r.setAttribute(svg, k, v);
      for (const [tag, a] of ICONS[this.name()] ?? Tag) {
        const child = this.r.createElement(tag, 'svg');
        for (const [k, v] of Object.entries(a)) this.r.setAttribute(child, k, String(v));
        this.r.appendChild(svg, child);
      }
      this.r.appendChild(host, svg);
    });
  }
}
