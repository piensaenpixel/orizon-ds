import { ComponentHarness } from '@angular/cdk/testing';
import { OporFieldHarness } from '@opor/ui/field/testing';
import { OporNavGroupHarness, type OporNavGroupHarnessFilters } from '@opor/ui/nav-group/testing';
import { OporNavItemHarness, type OporNavItemHarnessFilters } from '@opor/ui/nav-item/testing';
import { OporSelectHarness } from '@opor/ui/select/testing';

/** Test harness for `opor-sidebar`. */
export class OporSidebarHarness extends ComponentHarness {
  static hostSelector = 'opor-sidebar';

  private readonly toggleButton = this.locatorForOptional('.toggle');
  private readonly workspaceSelect = this.locatorForOptional(OporSelectHarness);
  private readonly workspaceField = this.locatorForOptional(OporFieldHarness.with({ selector: '.workspace' }));

  /** The name of the navigation landmark ("Main"): its aria-label, or the text of the element it is labelled by. */
  async getLabel(): Promise<string | null> {
    const host = await this.host();
    const id = await host.getAttribute('aria-labelledby');
    if (!id) return host.getAttribute('aria-label');
    const name = await this.locatorForOptional(`[id="${id}"]`)();
    return name ? (await name.text()).trim() : null;
  }

  async isCollapsed(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-collapsed')) !== null;
  }

  async hasToggle(): Promise<boolean> {
    return (await this.toggleButton()) !== null;
  }

  /** Presses the collapse button. */
  async toggle(): Promise<void> {
    const button = await this.toggleButton();
    if (!button) throw new Error('This sidebar has no collapse button: set hasToggle.');
    await button.click();
  }

  /** The workspace selector's label, or null when there is no selector (no workspaces, or collapsed). */
  async getWorkspaceLabel(): Promise<string | null> {
    const field = await this.workspaceField();
    return field ? field.getLabel() : null;
  }

  /** The workspace shown, or null when there is no selector. */
  async getWorkspace(): Promise<string | null> {
    const select = await this.workspaceSelect();
    return select ? select.getValueText() : null;
  }

  /** Chooses a workspace by its visible text. */
  async selectWorkspace(text: string | RegExp): Promise<void> {
    const select = await this.workspaceSelect();
    if (!select) throw new Error('This sidebar has no workspace selector: give it workspaces.');
    await select.select({ text });
  }

  async getGroups(filters: OporNavGroupHarnessFilters = {}): Promise<OporNavGroupHarness[]> {
    return this.locatorForAll(OporNavGroupHarness.with(filters))();
  }

  /** Every NavItem in the menu, the footer's included. */
  async getItems(filters: OporNavItemHarnessFilters = {}): Promise<OporNavItemHarness[]> {
    return this.locatorForAll(OporNavItemHarness.with(filters))();
  }

  /** The current page's item, or null. */
  async getCurrent(): Promise<OporNavItemHarness | null> {
    return this.locatorForOptional(OporNavItemHarness.with({ isCurrent: true }))();
  }
}
