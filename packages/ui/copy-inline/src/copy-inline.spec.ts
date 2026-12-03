import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporI18n } from '@opor/primitives/i18n';
import { OporField } from '@opor/ui/field';
import { OporFieldHarness } from '@opor/ui/field/testing';
import { OporCopyInlineHarness } from '@opor/ui/copy-inline/testing';
import { OporCopyInline, type OporCopyInlineSize } from './copy-inline';

const setClipboard = (writeText?: (t: string) => Promise<void>) =>
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: writeText ? { writeText } : undefined });

@Component({
  imports: [OporCopyInline, OporField],
  template: `
    <opor-copy-inline label="Copy connection string" text="db01.example.com:1521/ORCL" [size]="size()" (copied)="copies.push($event)" />
    <opor-field label="API key">
      <opor-copy-inline text="sk-live-1234" describedBy="key-note" />
    </opor-field>
    <p id="key-note">Copy the key now: you won't see it again.</p>
  `,
})
class Host {
  readonly size = signal<OporCopyInlineSize>('md');
  readonly copies: string[] = [];
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return { fixture, host: fixture.componentInstance, loader };
}

describe('OporCopyInline', () => {
  afterEach(() => setClipboard(undefined));

  it('shows the value and names its button by label, else "Copy"', async () => {
    const { loader } = await setup();
    const dsn = await loader.getHarness(OporCopyInlineHarness.with({ label: 'Copy connection string' }));
    expect(await dsn.getText()).toBe('db01.example.com:1521/ORCL');
    const key = await loader.getHarness(OporCopyInlineHarness.with({ text: 'sk-live-1234' }));
    expect(await key.getLabel()).toBe('Copy');
    expect(await key.getDescribedBy()).toEqual(['key-note']);
  });

  it('copies the value and shows the check only after a copy that worked', async () => {
    const writeText = jest.fn(() => Promise.resolve());
    setClipboard(writeText);
    const { fixture, loader, host } = await setup();
    const dsn = await loader.getHarness(OporCopyInlineHarness.with({ text: /db01/ }));
    await dsn.copy();
    // The clipboard promise settles, then the state renders: wait past both instead of a single tick
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r, 150));
    await fixture.whenStable();
    expect(writeText).toHaveBeenCalledWith('db01.example.com:1521/ORCL');
    expect(host.copies).toEqual(['db01.example.com:1521/ORCL']);
    expect(await dsn.isCopied()).toBe(true);
    expect(await dsn.getLabel()).toBe('Copy connection string');
  });

  it('never shows the check after a copy that failed', async () => {
    setClipboard(() => Promise.reject(new Error('denied')));
    const { fixture, loader } = await setup();
    const dsn = await loader.getHarness(OporCopyInlineHarness.with({ text: /db01/ }));
    await dsn.copy();
    // The clipboard promise settles, then the state renders: wait past both instead of a single tick
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r, 150));
    await fixture.whenStable();
    expect(await dsn.isCopied()).toBe(false);
  });

  it('inside a Field the Field is a group named by its label', async () => {
    const { loader } = await setup();
    expect(await (await loader.getHarness(OporFieldHarness)).isGroup()).toBe(true);
  });

  it('takes the field sizes and speaks Spanish with OporI18n', async () => {
    TestBed.inject(OporI18n).locale.set('es');
    const { loader, host } = await setup();
    const [dsn, key] = await loader.getAllHarnesses(OporCopyInlineHarness);
    expect(await dsn.getSize()).toBe('md');
    host.size.set('xs');
    expect(await dsn.getSize()).toBe('xs');
    expect(await key.getLabel()).toBe('Copiar');
  });

  it('has no axe violations, before and after a copy', async () => {
    setClipboard(() => Promise.resolve());
    const { fixture, loader } = await setup();
    const root = fixture.nativeElement as HTMLElement;
    await expect(root).toHaveNoAxeViolations();
    await (await loader.getHarness(OporCopyInlineHarness.with({ text: /db01/ }))).copy();
    // The clipboard promise settles, then the state renders: wait past both instead of a single tick
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r, 150));
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
  });
});
