import { oporIsOptionItem, oporOptionItems } from './options';

describe('option items', () => {
  it('turns plain strings and numbers into options and keeps option objects as they are', () => {
    const cloud = { value: 'cloud', label: 'Oracle Cloud', hint: 'Managed', disabled: true };
    expect(oporOptionItems<string | number>(['Yes', 2, cloud])).toEqual([{ value: 'Yes', label: 'Yes' }, { value: 2, label: '2' }, cloud]);
    expect(oporOptionItems([cloud])[0]).toBe(cloud);
  });

  it('tells an option object from a plain value', () => {
    expect(oporIsOptionItem({ value: 1, label: 'One' })).toBe(true);
    expect(oporIsOptionItem('One')).toBe(false);
    expect(oporIsOptionItem(2)).toBe(false);
  });
});
