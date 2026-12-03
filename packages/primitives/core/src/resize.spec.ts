import { Component, ElementRef, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { oporIsCut, oporResize } from './resize';

class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  readonly targets: Element[] = [];
  disconnected = false;
  constructor(readonly callback: (entries?: { target: Element }[]) => void) {
    FakeResizeObserver.instances.push(this);
  }
  observe(el: Element): void {
    this.targets.push(el);
  }
  disconnect(): void {
    this.disconnected = true;
  }
}

@Component({ selector: 'opor-test-resize', template: '<span #box>{{ text() }}</span>' })
class Resized {
  readonly text = signal('Short');
  readonly box = viewChild.required<ElementRef<HTMLElement>>('box');
  readonly runs = signal(0);
  constructor() {
    oporResize(
      () => [this.text(), this.box().nativeElement],
      () => this.runs.update((n) => n + 1),
    );
  }
}

describe('oporResize and oporIsCut', () => {
  const original = (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
  beforeEach(() => {
    FakeResizeObserver.instances = [];
    (globalThis as { ResizeObserver?: unknown }).ResizeObserver = FakeResizeObserver;
  });
  afterEach(() => {
    (globalThis as { ResizeObserver?: unknown }).ResizeObserver = original;
  });

  it('measures after render, on a resize and when a signal it reads changes; disconnects on destroy', async () => {
    const fixture = TestBed.createComponent(Resized);
    await fixture.whenStable();
    const c = fixture.componentInstance;
    expect(c.runs()).toBe(1);
    const first = FakeResizeObserver.instances[0];
    expect(first.targets).toEqual([c.box().nativeElement]);
    first.callback();
    expect(c.runs()).toBe(2);
    c.text.set('A longer text');
    await fixture.whenStable();
    expect(c.runs()).toBe(3);
    expect(first.disconnected).toBe(true);
    fixture.destroy();
    expect(FakeResizeObserver.instances[FakeResizeObserver.instances.length - 1].disconnected).toBe(true);
  });

  it('skips the first report of each element, which the measure after render already saw', async () => {
    const fixture = TestBed.createComponent(Resized);
    await fixture.whenStable();
    const c = fixture.componentInstance;
    const observer = FakeResizeObserver.instances[0];
    const target = c.box().nativeElement;
    observer.callback([{ target }]);
    expect(c.runs()).toBe(1);
    observer.callback([{ target }]);
    expect(c.runs()).toBe(2);
  });

  it('measures once without ResizeObserver', async () => {
    (globalThis as { ResizeObserver?: unknown }).ResizeObserver = undefined;
    const fixture = TestBed.createComponent(Resized);
    await fixture.whenStable();
    expect(fixture.componentInstance.runs()).toBe(1);
  });

  it('a text is cut when its content is wider than its box by more than a pixel', () => {
    const el = document.createElement('span');
    Object.defineProperty(el, 'clientWidth', { value: 100 });
    Object.defineProperty(el, 'scrollWidth', { value: 101, configurable: true });
    expect(oporIsCut(el)).toBe(false);
    Object.defineProperty(el, 'scrollWidth', { value: 120 });
    expect(oporIsCut(el)).toBe(true);
    expect(oporIsCut(null)).toBe(false);
  });
});
