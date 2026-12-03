import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporAnnouncer, OporToastStack } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OporCodeBlockPrimitive } from './code-block';

const setClipboard = (writeText?: (t: string) => Promise<void>) =>
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: writeText ? { writeText } : undefined });

@Component({
  imports: [OporCodeBlockPrimitive],
  template: `
    <section oporCodeBlockPrimitive #cb="oporCodeBlockPrimitive" title="install.sh" [code]="code()" [filename]="filename()" (copied)="last = $event">
      <span [id]="cb.titleId">{{ cb.title() }}</span>
      <button type="button" class="copy" [attr.aria-describedby]="cb.titleId" (click)="cb.copy()">{{ cb.messages().copy }}</button>
      @if (cb.hasDownload()) {
        <button type="button" class="download" [attr.aria-describedby]="cb.titleId" (click)="cb.download()">{{ cb.messages().download }}</button>
      }
      <span class="state">{{ cb.isCopied() ? cb.messages().copied : '' }}</span>
      <pre>{{ code() }}</pre>
    </section>
  `,
})
class Host {
  readonly code = signal('curl -fsSL https://orizon.example/install.sh | sh');
  readonly filename = signal<string | null>('install.sh');
  last = '';
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, el, host: fixture.componentInstance, q: (s: string) => el.querySelector(s) as HTMLElement };
}

describe('OporCodeBlockPrimitive', () => {
  afterEach(() => {
    setClipboard(undefined);
    TestBed.inject(OporToastStack).dismiss();
    document.body.innerHTML = '';
  });

  it('the title is a heading, not a native tooltip, and describes Copy and Download', async () => {
    const { q } = await setup();
    expect(q('section').hasAttribute('title')).toBe(false);
    const id = q('.copy').getAttribute('aria-describedby');
    expect(id && document.getElementById(id)?.textContent).toBe('install.sh');
    expect(q('.download').getAttribute('aria-describedby')).toBe(id);
  });

  it('copies the code, announces Copied once it worked and emits the text', async () => {
    const writeText = jest.fn(() => Promise.resolve());
    setClipboard(writeText);
    const { q, host, fixture } = await setup();
    q('.copy').click();
    await new Promise((r) => setTimeout(r));
    await fixture.whenStable();
    expect(writeText).toHaveBeenCalledWith(host.code());
    expect(host.last).toBe(host.code());
    expect(q('.state').textContent).toBe('Copied');
    await new Promise((r) => setTimeout(r, 150));
    expect(TestBed.inject(OporAnnouncer).text).toBe('Copied');
  });

  it('a copy that fails never says Copied; a red toast says to copy by hand', async () => {
    setClipboard(() => Promise.reject(new Error('denied')));
    const { q, host, fixture } = await setup();
    q('.copy').click();
    await new Promise((r) => setTimeout(r));
    await fixture.whenStable();
    expect(q('.state').textContent).toBe('');
    await new Promise((r) => setTimeout(r, 150));
    expect(TestBed.inject(OporAnnouncer).text).not.toBe('Copied');
    expect(host.last).toBe('');
    expect(TestBed.inject(OporToastStack).current()?.tone).toBe('red');
  });

  it('downloads the code as the file name; without one there is no Download', async () => {
    Object.assign(URL, { createObjectURL: jest.fn(() => 'blob:x'), revokeObjectURL: jest.fn() });
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe('install.sh');
    });
    const { q, host, fixture } = await setup();
    q('.download').click();
    expect(click).toHaveBeenCalledTimes(1);
    click.mockRestore();
    host.filename.set(null);
    await fixture.whenStable();
    expect(q('.download')).toBeNull();
  });

  it('its strings follow the language of OporI18n', async () => {
    const { q, fixture } = await setup();
    TestBed.inject(OporI18n).locale.set('es');
    await fixture.whenStable();
    expect(q('.copy').textContent).toBe('Copiar');
    expect(q('.download').textContent).toBe('Descargar');
    TestBed.inject(OporI18n).locale.set('en');
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
