import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporAnnouncer, OporToastStack } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OporCopyInlinePrimitive } from './copy-inline';

const setClipboard = (writeText?: (t: string) => Promise<void>) =>
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: writeText ? { writeText } : undefined });

@Component({
  imports: [OporCopyInlinePrimitive],
  template: `
    <span id="note">Copy the key now: you won't see it again</span>
    <button
      oporCopyInlinePrimitive
      #copy="oporCopyInlinePrimitive"
      [text]="text()"
      [label]="label()"
      describedBy="note"
      [attr.aria-label]="copy.name()"
      (copied)="copies.push($event)"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 4h16" /></svg>
    </button>
  `,
})
class Host {
  readonly text = signal('ora-prod-01.example.com:1521/ORCL');
  readonly label = signal<string | undefined>(undefined);
  readonly copies: string[] = [];
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, host: fixture.componentInstance, el, button: el.querySelector('button') as HTMLButtonElement };
}

describe('OporCopyInlinePrimitive', () => {
  afterEach(() => {
    setClipboard(undefined);
  });

  it('is a button that never submits, named "Copy" or by its label, and described by describedBy', async () => {
    const { fixture, host, button } = await setup();
    expect(button.getAttribute('type')).toBe('button');
    expect(button.getAttribute('aria-label')).toBe('Copy');
    expect(button.getAttribute('aria-describedby')).toBe('note');
    host.label.set('Copy connection string');
    await fixture.whenStable();
    expect(button.getAttribute('aria-label')).toBe('Copy connection string');
  });

  it('copies on click, says "Copied" and emits (copied); the name stays the same', async () => {
    const writeText = jest.fn(() => Promise.resolve());
    setClipboard(writeText);
    const { fixture, host, button } = await setup();
    button.click();
    // the clipboard resolves, the effect announces, and the announcer writes its text 100ms later
    await new Promise((r) => setTimeout(r));
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r, 150));
    expect(writeText).toHaveBeenCalledWith('ora-prod-01.example.com:1521/ORCL');
    expect(host.copies).toEqual(['ora-prod-01.example.com:1521/ORCL']);
    expect(button.hasAttribute('data-copied')).toBe(true);
    expect(button.getAttribute('aria-label')).toBe('Copy');
    expect(TestBed.inject(OporAnnouncer).text).toBe('Copied');
  });

  it('a copy that failed never says "Copied": it shows a red toast', async () => {
    setClipboard(() => Promise.reject(new Error('denied')));
    const { fixture, host, button } = await setup();
    button.click();
    await new Promise((r) => setTimeout(r));
    await fixture.whenStable();
    expect(button.hasAttribute('data-copied')).toBe(false);
    expect(host.copies).toEqual([]);
    expect(TestBed.inject(OporToastStack).current()).toMatchObject({ tone: 'red' });
  });

  it('speaks Spanish with OporI18n', async () => {
    TestBed.inject(OporI18n).locale.set('es');
    const { button } = await setup();
    expect(button.getAttribute('aria-label')).toBe('Copiar');
  });

  it('has no axe violations, before and after a copy', async () => {
    setClipboard(() => Promise.resolve());
    const { fixture, el, button } = await setup();
    await expect(el).toHaveNoAxeViolations();
    button.click();
    await new Promise((r) => setTimeout(r));
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
  });
});
