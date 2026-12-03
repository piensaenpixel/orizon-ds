import { Component, type TemplateRef, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OPOR_DIALOG_PANE_CLASS, OPOR_SCRIM_CLASS, oporDialog } from './dialog';

@Component({
  template: `
    <button type="button" class="opener" (click)="open()">Open</button>
    <ng-template #tpl>
      <h2 data-opor-dialog-title tabindex="-1">Settings</h2>
      <button type="button" class="inside" (click)="dialog.close(0)">Done</button>
    </ng-template>
  `,
})
class Host {
  readonly tpl = viewChild.required<TemplateRef<unknown>>('tpl');
  dismissed = 0;
  readonly dialog = oporDialog({ dismiss: () => (this.dismissed++, this.dialog.close(0)) });
  open(): void {
    this.dialog.open(this.tpl(), { ariaLabel: 'Settings', id: 'settings-dialog' });
  }
}

const settle = () => new Promise((r) => setTimeout(r, 0));

describe('oporDialog', () => {
  afterEach(() => (document.body.innerHTML = ''));

  it('opens a modal dialog, focuses its title, closes on Escape and gives focus back', async () => {
    const fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    const host = fixture.componentInstance;
    const opener = document.querySelector<HTMLElement>('.opener') as HTMLElement;
    opener.focus();
    opener.click();
    await fixture.whenStable();
    await settle();
    const box = host.dialog.container() as HTMLElement;
    expect(box.getAttribute('role')).toBe('dialog');
    expect(box.getAttribute('aria-modal')).toBe('true');
    expect(box.id).toBe('settings-dialog');
    expect(document.querySelector(`.${OPOR_DIALOG_PANE_CLASS}`)).not.toBeNull();
    expect(document.querySelector(`.${OPOR_SCRIM_CLASS}`)).not.toBeNull();
    expect(document.activeElement?.textContent).toBe('Settings');
    expect(host.dialog.attached()).toBe(true);

    box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await fixture.whenStable();
    await settle();
    expect(host.dismissed).toBe(1);
    expect(host.dialog.attached()).toBe(false);
    expect(document.activeElement).toBe(opener);
  });
});
