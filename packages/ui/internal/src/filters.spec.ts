import { oporDescribeFilters } from './filters';

describe('oporDescribeFilters', () => {
  it('writes patterns as patterns (JSON.stringify would give {}) and leaves out unset filters', () => {
    expect(oporDescribeFilters({ text: /Daily/i, checked: true, selector: undefined })).toBe('{ text: /Daily/i, checked: true }');
    expect(oporDescribeFilters({ text: 'No' })).toBe('{ text: "No" }');
  });
});
