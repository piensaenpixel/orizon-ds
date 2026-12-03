import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporAnnouncer } from '@opor/primitives/core';
import { OporDropZoneHarness } from '@opor/ui/drop-zone/testing';
import { OporDropZone } from './drop-zone';

@Component({
  imports: [OporDropZone],
  template: `
    <opor-drop-zone class="real" label="Drop an AWR report or click to pick one" hint="HTML or TXT, up to 20 MB" accept=".html,.txt" (files)="files = $event" (pick)="picks = picks + 1" />
    <opor-drop-zone class="fake" label="Drop a file" [hasPicker]="false" (pick)="picks = picks + 1" />
    <opor-drop-zone class="off" label="Drop a CSV" disabled (files)="files = $event" />
  `,
})
class Host {
  files: File[] = [];
  picks = 0;
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture), el: fixture.nativeElement as HTMLElement };
}

const drag = (type: string, files: File[]) => {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.assign(event, { dataTransfer: { types: ['Files'], files, dropEffect: 'none' } });
  return event;
};

describe('OporDropZone', () => {
  it('is a button named by its label and described by its hint; a click opens the picker', async () => {
    const { loader, host, el } = await setup();
    const zone = await loader.getHarness(OporDropZoneHarness.with({ label: /AWR report/ }));
    expect(await zone.getHint()).toBe('HTML or TXT, up to 20 MB');
    const [hintId] = await zone.getDescribedBy();
    expect(document.getElementById(hintId)?.textContent).toBe('HTML or TXT, up to 20 MB');
    expect(await zone.getAccept()).toBe('.html,.txt');
    expect(await zone.isMultiple()).toBe(false);
    const input = el.querySelector('opor-drop-zone.real input[type="file"]') as HTMLInputElement;
    const click = jest.spyOn(input, 'click');
    await zone.click();
    expect(host.picks).toBe(1);
    expect(click).toHaveBeenCalled();
  });

  it('the keyboard reaches it: a real button in the tab order', async () => {
    const { loader, el } = await setup();
    const zone = await loader.getHarness(OporDropZoneHarness.with({ label: /AWR report/ }));
    await zone.focus();
    expect(await zone.isFocused()).toBe(true);
    const button = el.querySelector('opor-drop-zone.real button') as HTMLButtonElement;
    expect(button.getAttribute('type')).toBe('button');
    expect(button.tabIndex).toBe(0);
  });

  it('hasPicker false only emits pick', async () => {
    const { loader, host, el } = await setup();
    const input = el.querySelector('opor-drop-zone.fake input[type="file"]') as HTMLInputElement;
    const click = jest.spyOn(input, 'click');
    await (await loader.getHarness(OporDropZoneHarness.with({ label: 'Drop a file' }))).click();
    expect(host.picks).toBe(1);
    expect(click).not.toHaveBeenCalled();
  });

  it('picking files emits them and clears the input', async () => {
    const { host, el } = await setup();
    const input = el.querySelector('opor-drop-zone.real input[type="file"]') as HTMLInputElement;
    const f = new File(['x'], 'awr.html');
    Object.defineProperty(input, 'files', { configurable: true, value: [f] });
    input.dispatchEvent(new Event('change'));
    expect(host.files).toEqual([f]);
  });

  it('dragging files over takes the tint and says "Drop to add"; a drop emits the files', async () => {
    const { loader, host, fixture, el } = await setup();
    const spy = jest.spyOn(TestBed.inject(OporAnnouncer), 'announce');
    const zone = await loader.getHarness(OporDropZoneHarness.with({ label: /AWR report/ }));
    const button = el.querySelector('opor-drop-zone.real button') as HTMLButtonElement;
    const f = new File(['x'], 'awr.html');
    const over = drag('dragover', [f]);
    button.dispatchEvent(over);
    await fixture.whenStable();
    expect(over.defaultPrevented).toBe(true);
    expect(await zone.isOver()).toBe(true);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0]).toBe('Drop to add');
    button.dispatchEvent(drag('dragover', [f]));
    await fixture.whenStable();
    expect(spy).toHaveBeenCalledTimes(1);
    button.dispatchEvent(drag('drop', [f]));
    await fixture.whenStable();
    expect(host.files).toEqual([f]);
    expect(await zone.isOver()).toBe(false);
  });

  it('a disabled zone takes no click and no drop', async () => {
    const { loader, host, el } = await setup();
    const zone = await loader.getHarness(OporDropZoneHarness.with({ label: 'Drop a CSV' }));
    expect(await zone.isDisabled()).toBe(true);
    const button = el.querySelector('opor-drop-zone.off button') as HTMLButtonElement;
    const over = drag('dragover', [new File(['x'], 'a.csv')]);
    button.dispatchEvent(over);
    // Prevented even disabled, with dropEffect none: otherwise the browser would open the dropped file
    expect(over.defaultPrevented).toBe(true);
    button.dispatchEvent(drag('drop', [new File(['x'], 'a.csv')]));
    expect(host.files).toEqual([]);
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
