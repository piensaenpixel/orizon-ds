import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporAnnouncer } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OporDropZonePrimitive, oporAcceptsFile } from './drop-zone';

@Component({
  imports: [OporDropZonePrimitive],
  template: `
    <div oporDropZonePrimitive #zone="oporDropZonePrimitive" label="Drop a file" [hint]="hint()" describedBy="extra" [disabled]="disabled()" [accept]="accept()" [isMultiple]="multiple()" (files)="files = $event" (pick)="picks = picks + 1">
      <button type="button" [attr.aria-describedby]="zone.ariaDescribedBy()" (click)="zone.open(file)"><span>{{ zone.label() }}</span></button>
      <span [id]="zone.hintId">{{ hint() }}</span>
      <input #file type="file" hidden (change)="zone.picked($event)" />
    </div>
    <span id="extra">Max 20 MB</span>
  `,
})
class Host {
  readonly hint = signal<string | undefined>('HTML or TXT');
  readonly disabled = signal(false);
  readonly accept = signal<string | undefined>(undefined);
  readonly multiple = signal(true);
  files: File[] = [];
  picks = 0;
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, host: fixture.componentInstance, el, root: el.querySelector('[oporDropZonePrimitive]') as HTMLElement, button: el.querySelector('button') as HTMLButtonElement };
}

const drag = (type: string, types: string[], files: File[] = []) => {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.assign(event, { dataTransfer: { types, files, dropEffect: 'none' } });
  return event;
};

describe('OporDropZonePrimitive', () => {
  it('describes the button with the hint, then describedBy; without a hint only describedBy', async () => {
    const { fixture, host, button } = await setup();
    const ids = button.getAttribute('aria-describedby')?.split(' ') ?? [];
    expect(ids).toHaveLength(2);
    expect(ids[1]).toBe('extra');
    host.hint.set(undefined);
    await fixture.whenStable();
    expect(button.getAttribute('aria-describedby')).toBe('extra');
  });

  it('open emits pick and clicks the file input; not while disabled', async () => {
    const { fixture, host, el, button } = await setup();
    const input = el.querySelector('input') as HTMLInputElement;
    const click = jest.spyOn(input, 'click');
    button.click();
    expect(host.picks).toBe(1);
    expect(click).toHaveBeenCalledTimes(1);
    host.disabled.set(true);
    await fixture.whenStable();
    button.click();
    expect(host.picks).toBe(1);
  });

  it('only files count as a drag: text is ignored', async () => {
    const { root } = await setup();
    const text = drag('dragover', ['text/plain']);
    root.dispatchEvent(text);
    expect(text.defaultPrevented).toBe(false);
    expect(root.hasAttribute('data-over')).toBe(false);
  });

  it('files over: data-over and "Drop to add" in the language of OporI18n; leaving for a child keeps it', async () => {
    const { fixture, root, button } = await setup();
    TestBed.inject(OporI18n).locale.set('es');
    const spy = jest.spyOn(TestBed.inject(OporAnnouncer), 'announce');
    root.dispatchEvent(drag('dragenter', ['Files']));
    await fixture.whenStable();
    expect(root.hasAttribute('data-over')).toBe(true);
    expect(spy.mock.calls[0][0]).toBe('Suelta para añadir');
    const toChild = drag('dragleave', ['Files']);
    Object.assign(toChild, { relatedTarget: button });
    root.dispatchEvent(toChild);
    await fixture.whenStable();
    expect(root.hasAttribute('data-over')).toBe(true);
    root.dispatchEvent(drag('dragleave', ['Files']));
    await fixture.whenStable();
    expect(root.hasAttribute('data-over')).toBe(false);
  });

  it('a drop emits the files; a disabled zone ignores it', async () => {
    const { fixture, host, root } = await setup();
    const f = new File(['x'], 'awr.html');
    root.dispatchEvent(drag('drop', ['Files'], [f]));
    expect(host.files).toEqual([f]);
    host.files = [];
    host.disabled.set(true);
    await fixture.whenStable();
    root.dispatchEvent(drag('drop', ['Files'], [f]));
    expect(host.files).toEqual([]);
  });

  it('disabled: files dragged over still prevent the default, with the not-allowed drop effect', async () => {
    const { fixture, host, root } = await setup();
    host.disabled.set(true);
    await fixture.whenStable();
    const over = drag('dragover', ['Files']);
    root.dispatchEvent(over);
    expect(over.defaultPrevented).toBe(true);
    expect((over as unknown as { dataTransfer: DataTransfer }).dataTransfer.dropEffect).toBe('none');
    expect(root.hasAttribute('data-over')).toBe(false);
  });

  it('a drop keeps only what accept takes, and one file without isMultiple; what is left out is announced', async () => {
    const { fixture, host, root } = await setup();
    const spy = jest.spyOn(TestBed.inject(OporAnnouncer), 'announce');
    host.accept.set('.html, text/plain, image/*');
    host.multiple.set(false);
    await fixture.whenStable();
    const html = new File(['x'], 'AWR.HTML');
    const txt = new File(['x'], 'notes', { type: 'text/plain' });
    const png = new File(['x'], 'chart.png', { type: 'image/png' });
    const zip = new File(['x'], 'dump.zip', { type: 'application/zip' });
    root.dispatchEvent(drag('drop', ['Files'], [zip, html, txt, png]));
    expect(host.files).toEqual([html]);
    expect(spy).toHaveBeenLastCalledWith('dump.zip not added: this file type is not accepted. 2 more files left out: one file at a time', expect.anything(), root);
    host.multiple.set(true);
    await fixture.whenStable();
    root.dispatchEvent(drag('drop', ['Files'], [zip, zip, txt]));
    expect(host.files).toEqual([txt]);
    expect(spy).toHaveBeenLastCalledWith('2 files not added: their file type is not accepted', expect.anything(), root);
  });

  it('oporAcceptsFile follows the picker: extensions, MIME types and type/*', () => {
    expect(oporAcceptsFile({ name: 'a.TXT', type: '' }, '.txt')).toBe(true);
    expect(oporAcceptsFile({ name: 'a.png', type: 'image/png' }, 'image/*')).toBe(true);
    expect(oporAcceptsFile({ name: 'a.png', type: 'image/png' }, 'text/html,.txt')).toBe(false);
    expect(oporAcceptsFile({ name: 'a.bin', type: '' }, '')).toBe(true);
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
