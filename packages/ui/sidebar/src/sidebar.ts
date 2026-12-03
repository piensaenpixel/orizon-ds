import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, computed, inject, input, linkedSignal, output } from '@angular/core';
import { type OporOptions, oporId } from '@opor/primitives/core';
import { OporSidebarPrimitive } from '@opor/primitives/sidebar';
import { OporField } from '@opor/ui/field';
import { OporIconButton } from '@opor/ui/icon-button';
import { OporSelect } from '@opor/ui/select';

/**
 * Sidebar: the app's side menu, a navigation landmark ("Main") that holds, top to bottom:
 *
 * - `[slot=logo]`: the product's logo (a link home), and the collapse button when `hasToggle`;
 * - the workspace selector, when `workspaces` has options: a Select under its label ("Workspace", or
 *   `workspaceLabel`), two-way on `[(workspace)]`;
 * - the content: NavGroups of NavItems (a count per item with NavItem's `count`);
 * - `[slot=footer]`: what stays at the bottom (Settings, Help).
 *
 * `isCollapsed` (two-way: `[(isCollapsed)]`, or the button of `hasToggle`, a toggle named "Collapse menu" with
 * aria-pressed) shows only icons: every NavGroup and NavItem inside collapses (it provides `OPOR_NAV_GROUP`), labels
 * show in tooltips, and the workspace selector hides. It fills its container's height and scrolls its groups.
 *
 * ```html
 * <opor-sidebar hasToggle [workspaces]="workspaces" [(workspace)]="workspace" [(isCollapsed)]="collapsed">
 *   <a slot="logo" href="/" aria-label="Orizon home"><img src="logo.svg" alt="" /></a>
 *   <opor-nav-group>…</opor-nav-group>
 *   <opor-nav-group label="Management" isCollapsible>…</opor-nav-group>
 *   <opor-nav-group slot="footer">…</opor-nav-group>
 * </opor-sidebar>
 * ```
 */
@Component({
  selector: 'opor-sidebar',
  exportAs: 'oporSidebar',
  imports: [OporField, OporIconButton, OporSelect],
  hostDirectives: [{ directive: OporSidebarPrimitive, inputs: ['label', 'isCollapsed'], outputs: ['isCollapsedChange'] }],
  template: `
    @if (sidebar.nameLang()) {
      <span class="opor-visually-hidden" data-opor-own [id]="nameId" [attr.lang]="sidebar.nameLang()">{{ sidebar.name() }}</span>
    }
    <div class="top">
      <span class="logo"><ng-content select="[slot=logo]" /></span>
      @if (hasToggle()) {
        <button
          opor-icon-button
          class="toggle"
          data-opor-own
          size="sm"
          tooltipSide="end"
          [label]="sidebar.messages().collapse"
          [attr.lang]="sidebar.langAttribute()"
          [attr.aria-pressed]="sidebar.collapsed()"
          (click)="sidebar.toggle()"
        >
          <svg slot="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
            <rect width="18" height="18" x="3" y="3" rx="2" />
            <path d="M9 3v18" />
          </svg>
        </button>
      }
    </div>
    @if (hasWorkspaces() && !sidebar.collapsed()) {
      <opor-field class="workspace" data-opor-own [label]="workspaceLabel() || sidebar.messages().workspace" [labelLang]="workspaceLabel() ? null : sidebar.langAttribute()">
        <opor-select [options]="workspaces()" [value]="chosenWorkspace()" (valueChange)="chooseWorkspace($event)" />
      </opor-field>
    }
    <div class="groups"><ng-content /></div>
    <div class="footer"><ng-content select="[slot=footer]" /></div>
  `,
  styleUrl: './sidebar.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-sidebar' },
})
export class OporSidebar {
  /** Show the button that collapses the menu to icons. */
  readonly hasToggle = input(false, { transform: booleanAttribute });
  /** The workspaces to choose from (strings or `{ value, label }`). Empty: no selector. */
  readonly workspaces = input<OporOptions<string>>([]);
  /** The workspace chosen. Two-way: `[(workspace)]`. */
  readonly workspace = input<string | null | undefined>(undefined);
  readonly workspaceChange = output<string>();
  /** The selector's label. Default: "Workspace", in the language of OporI18n. */
  readonly workspaceLabel = input<string | null | undefined>(undefined);

  protected readonly sidebar = inject(OporSidebarPrimitive);
  protected readonly nameId = oporId('opor-sidebar-name');

  constructor() {
    // The library's "Main" in another language than the page: the hidden span, which carries lang, names it
    this.sidebar.nameWith(this.nameId);
  }
  protected readonly hasWorkspaces = computed(() => (this.workspaces()?.length ?? 0) > 0);
  /** The workspace on screen: follows `workspace`, and the person's choice. */
  protected readonly chosenWorkspace = linkedSignal(() => this.workspace());

  protected chooseWorkspace(value: string): void {
    this.chosenWorkspace.set(value);
    this.workspaceChange.emit(value);
  }
}
