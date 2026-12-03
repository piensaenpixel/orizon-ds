/**
 * Saves `text` as a file named `filename` (CodeBlock's Download), through a temporary link. `doc` is the document to
 * create the link in (inject `DOCUMENT`). The object URL is revoked on the next task: some browsers start the download
 * after `click()` returns.
 */
export function oporDownloadText(doc: Document, filename: string, text: string, type = 'text/plain'): void {
  const view = doc.defaultView;
  const url = view?.URL ?? (typeof URL === 'undefined' ? undefined : URL);
  if (!url?.createObjectURL) return;
  const a = doc.createElement('a');
  a.href = url.createObjectURL(new Blob([text], { type }));
  a.download = filename;
  a.click();
  setTimeout(() => url.revokeObjectURL(a.href));
}
