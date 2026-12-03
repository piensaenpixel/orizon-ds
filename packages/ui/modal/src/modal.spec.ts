import { Component, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OPOR_SECTION_LEVEL } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OporToastService } from '@opor/primitives/toast';
import { OporModalHarness } from '@opor/ui/modal/testing';
import { OporNavGroup } from '@opor/ui/nav-group';
import { OporNavItem } from '@opor/ui/nav-item';
import { OporToaster } from '@opor/ui/toast';
import { OporModal, OporModalNav, type OporModalSize } from './modal';

@Component({ selector: 'opor-test-level', template: `{{ level?.level() }}` })
class Level {
  readonly level = inject(OPOR_SECTION_LEVEL, { optional: true });
}

@Component({
  imports: [OporModal, OporModalNav, OporNavGroup, OporNavItem, OporToaster, Level],
  template: `
    <button type="button" class="opener" (click)="open.set(true)">Rename</button>
    <opor-modal title="Rename workflow" description="The new name shows everywhere." [size]="size()" [isOpen]="open()" (isOpenChange)="changes.push($event); open.set($event)">
      <label>Name <input class="name" data-autofocus /></label>
      <opor-test-level />
      <button type="button" slot="footer" class="cancel" (click)="open.set(false)">Cancel</button>
    </opor-modal>
    <opor-modal label="Confirm" [hasClose]="false" [isOpen]="confirm()" (isOpenChange)="confirm.set($event)"><p>Delete it?</p></opor-modal>
    <opor-modal title="Settings" [isOpen]="settings()" (isOpenChange)="settings.set($event)">
      <opor-modal-nav [section]="section()" [heading]="section() === 'profile' ? 'Profile' : 'Members'">
        <opor-nav-group label="Account">
          <button opor-nav-item label="Profile" [isCurrent]="section() === 'profile'" (click)="section.set('profile')"></button>
          <button opor-nav-item label="Members" [isCurrent]="section() === 'members'" (click)="section.set('members')"></button>
        </opor-nav-group>
        <span slot="footer" class="user">Ana García</span>
      </opor-modal-nav>
      <p>Section {{ section() }}</p>
      <opor-test-level />
    </opor-modal>
    <opor-toaster />
  `,
})
class Host {
  readonly open = signal(false);
  readonly confirm = signal(false);
  readonly settings = signal(false);
  readonly section = signal('profile');
  readonly size = signal<OporModalSize>('md');
  readonly changes: boolean[] = [];
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  const [rename, confirm, settings] = await loader.getAllHarnesses(OporModalHarness);
  const settle = async () => {
    await fixture.whenStable();
    await wait(0);
    await fixture.whenStable();
  };
  return { fixture, host: fixture.componentInstance, rename, confirm, settings, settle };
}

const dialogOf = (title: string) => Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"]')).find((d) => d.textContent?.includes(title)) as HTMLElement;

describe('OporModal', () => {
  afterEach(() => {
    TestBed.inject(OporToastService).dismiss();
    document.body.innerHTML = '';
  });

  it('opens a modal dialog named by its title and described by its description; focus moves in', async () => {
    const { host, rename, settle } = await setup();
    expect(await rename.isOpen()).toBe(false);
    (document.querySelector('.opener') as HTMLElement).focus();
    host.open.set(true);
    await settle();
    expect(await rename.isOpen()).toBe(true);
    expect(await rename.getTitle()).toBe('Rename workflow');
    expect(await rename.getDescription()).toBe('The new name shows everywhere.');
    const dialog = dialogOf('Rename workflow');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(document.getElementById(dialog.getAttribute('aria-labelledby') ?? '')?.tagName).toBe('H2');
    expect(document.getElementById(dialog.getAttribute('aria-describedby') ?? '')?.textContent).toBe('The new name shows everywhere.');
    expect(document.activeElement?.classList).toContain('name');
    expect(dialog.querySelector('.foot .cancel')).not.toBeNull();
    expect(dialog.querySelector('.surface')?.getAttribute('data-size')).toBe('md');
    expect(host.changes).toEqual([]);
  });

  it('Escape and the close button close it as the person did, and focus goes back to the opener', async () => {
    const { host, rename, settle } = await setup();
    const opener = document.querySelector('.opener') as HTMLElement;
    opener.focus();
    host.open.set(true);
    await settle();
    dialogOf('Rename workflow').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await settle();
    await wait(200);
    expect(host.changes).toEqual([false]);
    expect(await rename.isOpen()).toBe(false);
    expect(document.activeElement).toBe(opener);
    host.open.set(true);
    await settle();
    expect(await rename.hasClose()).toBe(true);
    await rename.close();
    await settle();
    await wait(200);
    expect(host.changes).toEqual([false, false]);
    expect(await rename.isOpen()).toBe(false);
  });

  it('a click on the backdrop closes it', async () => {
    const { host, rename, settle } = await setup();
    host.open.set(true);
    await settle();
    (document.querySelector('.cdk-overlay-backdrop') as HTMLElement).click();
    await settle();
    await wait(200);
    expect(host.changes).toEqual([false]);
    expect(await rename.isOpen()).toBe(false);
  });

  it('the close button is named in the language of OporI18n; size lg; sections inside get level 3', async () => {
    const { host, settle } = await setup();
    host.size.set('lg');
    host.open.set(true);
    await settle();
    const dialog = dialogOf('Rename workflow');
    expect(dialog.querySelector('.close')?.getAttribute('aria-label')).toBe('Close');
    expect(dialog.querySelector('.surface')?.getAttribute('data-size')).toBe('lg');
    expect(dialog.querySelector('opor-test-level')?.textContent).toBe('3');
    TestBed.inject(OporI18n).locale.set('es');
    await settle();
    expect(dialog.querySelector('.close')?.getAttribute('aria-label')).toBe('Cerrar');
  });

  it('without a title it is named by label; hasClose=false hides the close button', async () => {
    const { host, confirm, settle } = await setup();
    host.confirm.set(true);
    await settle();
    expect(await confirm.getLabel()).toBe('Confirm');
    expect(await confirm.getTitle()).toBeNull();
    expect(await confirm.hasClose()).toBe(false);
    expect(dialogOf('Delete it?').hasAttribute('aria-labelledby')).toBe(false);
  });

  it('the settings Modal: sections in a named nav, a section heading, level 4 inside, and its footer', async () => {
    const { host, settings, settle } = await setup();
    host.settings.set(true);
    await settle();
    expect(await settings.isSettings()).toBe(true);
    expect(await settings.getSectionHeading()).toBe('Profile');
    const dialog = dialogOf('Settings');
    const nav = dialog.querySelector('nav') as HTMLElement;
    expect(document.getElementById(nav.getAttribute('aria-labelledby') ?? '')?.textContent).toBe('Settings sections');
    expect(nav.querySelector('[aria-current="page"]')?.textContent).toContain('Profile');
    expect(dialog.querySelector('.side .user')?.textContent).toBe('Ana García');
    expect(dialog.querySelector('opor-test-level')?.textContent).toBe('4');
    (nav.querySelectorAll('button')[1] as HTMLElement).click();
    await settle();
    expect(await settings.getSectionHeading()).toBe('Members');
    expect(nav.querySelector('[aria-current="page"]')?.textContent).toContain('Members');
    expect(await settings.getBodyText()).toContain('Section members');
  });

  it('a toast shown over the open Modal: the dialog owns the toast region (aria-owns)', async () => {
    const { host, settle } = await setup();
    host.open.set(true);
    await settle();
    TestBed.inject(OporToastService).show('Workflow renamed');
    await settle();
    const region = document.querySelector('body > .region') as HTMLElement;
    const dialog = dialogOf('Rename workflow');
    expect(region.id).toBeTruthy();
    expect((dialog.getAttribute('aria-owns') ?? '').split(' ')).toContain(region.id);
    host.open.set(false);
    await settle();
    await wait(200);
    expect(document.querySelector(`[aria-owns~="${region.id}"]`)).toBeNull();
  });

  it('has no axe violations while open', async () => {
    const { host, settle } = await setup();
    host.open.set(true);
    await settle();
    await expect(dialogOf('Rename workflow')).toHaveNoAxeViolations();
    host.open.set(false);
    host.settings.set(true);
    await settle();
    await wait(200);
    await expect(dialogOf('Settings')).toHaveNoAxeViolations();
  });
});
