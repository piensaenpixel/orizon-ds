import { oporDownloadText } from './download';

describe('oporDownloadText', () => {
  it('clicks a temporary link to an object URL with the file name, then revokes it', () => {
    jest.useFakeTimers();
    const create = jest.fn(() => 'blob:x');
    const revoke = jest.fn();
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke });
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe('install.sh');
      expect(this.getAttribute('href')).toBe('blob:x');
    });
    oporDownloadText(document, 'install.sh', 'echo hi');
    expect(click).toHaveBeenCalledTimes(1);
    jest.runAllTimers();
    expect(revoke).toHaveBeenCalledWith('blob:x');
    click.mockRestore();
    jest.useRealTimers();
  });
});
