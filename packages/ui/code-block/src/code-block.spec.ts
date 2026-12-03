import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporAnnouncer } from '@opor/primitives/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporCodeBlockHarness } from '@opor/ui/code-block/testing';
import { OporCodeBlock } from './code-block';

const setClipboard = (writeText?: (t: string) => Promise<void>) =>
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: writeText ? { writeText } : undefined });

@Component({
  imports: [OporCodeBlock],
  template: `
    <opor-code-block title="install.sh" filename="install.sh" [code]="script" [maxHeight]="maxHeight()" (copied)="copied = $event" />
    <opor-code-block title="Grants" language="sql" [code]="grants" [level]="level()" />
  `,
})
class Host {
  readonly script = '#!/bin/sh\ncurl -fsSL "$URL" | sh # install the agent';
  readonly grants = "GRANT SELECT ON v$session TO orizon; -- read only\nSELECT COUNT(*) FROM dba_users WHERE username = 'ORIZON';";
  readonly maxHeight = signal<number | null>(null);
  readonly level = signal<number | null>(null);
  copied = '';
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return {
    fixture,
    host: fixture.componentInstance,
    root: fixture.nativeElement as HTMLElement,
    shell: await loader.getHarness(OporCodeBlockHarness.with({ title: 'install.sh' })),
    sql: await loader.getHarness(OporCodeBlockHarness.with({ title: 'Grants' })),
  };
}

describe('OporCodeBlock', () => {
  afterEach(() => {
    setClipboard(undefined);
    document.body.innerHTML = '';
  });

  it('shows the code as it is, coloured by language', async () => {
    const { shell, sql, root, host } = await setup();
    expect(await shell.getText()).toBe(host.script);
    expect(await sql.getText()).toBe(host.grants);
    expect(await sql.getLanguage()).toBe('sql');
    const sqlBlock = root.querySelectorAll('opor-code-block')[1];
    expect(sqlBlock.querySelector('.code .k')?.textContent).toBe('GRANT');
    expect(sqlBlock.querySelector('.code .f')?.textContent).toBe('COUNT');
    expect(sqlBlock.querySelector('.code .c')?.textContent).toBe('-- read only');
    expect(root.querySelector('opor-code-block .code .c')?.textContent).toBe('# install the agent');
  });

  it('Copy and Download are told apart by the title; Download only with a filename', async () => {
    const { shell, sql, root } = await setup();
    expect(await shell.hasDownload()).toBe(true);
    expect(await sql.hasDownload()).toBe(false);
    const [first, second] = [...root.querySelectorAll<HTMLElement>('opor-code-block .copy')];
    expect(first.hasAttribute('aria-label')).toBe(false);
    expect(first.textContent?.trim()).toBe('Copy');
    const title = (b: HTMLElement) => document.getElementById(b.getAttribute('aria-describedby') ?? '')?.textContent;
    expect(title(first)).toBe('install.sh');
    expect(title(second)).toBe('Grants');
    expect(title(root.querySelector<HTMLElement>('.download') as HTMLElement)).toBe('install.sh');
  });

  it('says Copied only once the copy worked, and emits the text', async () => {
    setClipboard(() => Promise.resolve());
    const { shell, sql, host } = await setup();
    await shell.copy();
    await new Promise((r) => setTimeout(r));
    expect(await shell.isCopied()).toBe(true);
    expect(host.copied).toBe(host.script);
    const button = document.querySelector('opor-code-block .copy') as HTMLElement;
    expect(button.textContent?.trim()).toBe('Copied');
    expect(document.querySelector('opor-code-block [role="status"]')).toBeNull();
    await new Promise((r) => setTimeout(r, 150));
    expect(TestBed.inject(OporAnnouncer).text).toBe('Copied');
    setClipboard(() => Promise.reject(new Error('denied')));
    await sql.copy();
    await new Promise((r) => setTimeout(r));
    expect(await sql.isCopied()).toBe(false);
  });

  it('the title is a heading only with a level (2 to 6)', async () => {
    const { sql, host, fixture } = await setup();
    expect(await sql.getLevel()).toBeNull();
    host.level.set(4);
    await fixture.whenStable();
    expect(await sql.getLevel()).toBe(4);
    host.level.set(9);
    await fixture.whenStable();
    expect(await sql.getLevel()).toBe(6);
  });

  it('with maxHeight it scrolls: a Tab stop named by the title', async () => {
    const { shell, host, fixture, root } = await setup();
    expect(await shell.isScrollable()).toBe(false);
    host.maxHeight.set(120);
    await fixture.whenStable();
    expect(await shell.isScrollable()).toBe(true);
    const pre = root.querySelector('opor-code-block .code') as HTMLElement;
    expect(pre.getAttribute('role')).toBe('region');
    expect(pre.style.maxHeight).toBe('120px');
  });

  it('has no axe violations, scrolling or not', async () => {
    const { root, host, fixture } = await setup();
    await expect(root).toHaveNoAxeViolations();
    host.maxHeight.set(80);
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
  });
});
