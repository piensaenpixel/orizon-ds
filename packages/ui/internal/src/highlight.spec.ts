import { oporEscapeHtml, oporHighlight, oporHighlightShell, oporHighlightSql } from './highlight';

/** The text without the markup, as the browser would show it. */
const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

describe('highlight', () => {
  it('escapes HTML, so the output is safe for innerHTML', () => {
    expect(oporEscapeHtml('<b>&')).toBe('&lt;b&gt;&amp;');
    expect(oporHighlightSql("SELECT '<script>'")).not.toContain('<script>');
  });

  it('SQL: keywords, functions, strings, numbers and comments, case-insensitive; the text never changes', () => {
    const sql = "select COUNT(*) from dba_users where created > sysdate - 30 and name = 'O''Brien' -- recent";
    const html = oporHighlightSql(sql);
    expect(html).toContain('<span class="k">select</span>');
    expect(html).toContain('<span class="f">COUNT</span>');
    expect(html).toContain('<span class="v">30</span>');
    expect(html).toContain(`<span class="s">'O''Brien'</span>`);
    expect(html).toContain('<span class="c">-- recent</span>');
    expect(text(html)).toBe(sql);
  });

  it('SQL: a word inside an identifier is not a keyword, a function needs its bracket', () => {
    expect(oporHighlightSql('user_from_count')).toBe('user_from_count');
    expect(oporHighlightSql('count')).toBe('count');
  });

  it('shell: strings, variables, flags, a few commands and # comments, but not a shebang', () => {
    const sh = '#!/bin/bash\nsqlplus -s "$USER" ${PASS} # connect';
    const html = oporHighlightShell(sh);
    expect(html.split('\n')[0]).toBe('#!/bin/bash');
    expect(html).toContain('<span class="k">sqlplus</span>');
    expect(html).toContain('<span class="f">-s</span>');
    expect(html).toContain('<span class="s">"$USER"</span>');
    expect(html).toContain('<span class="v">${PASS}</span>');
    expect(html).toContain('<span class="c"># connect</span>');
    expect(text(html)).toBe(sh);
  });

  it('picks by language; plain only escapes', () => {
    expect(oporHighlight('SELECT 1', 'sql')).toContain('class="k"');
    expect(oporHighlight('echo 1', 'shell')).toContain('class="k"');
    expect(oporHighlight('SELECT <1>', 'plain')).toBe('SELECT &lt;1&gt;');
  });
});
