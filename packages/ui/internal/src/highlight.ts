// Syntax colouring for the code surfaces (CodeBlock, a SQL editor). It only wraps words in spans (.k keyword,
// .f function, .s string, .v number, .c comment; colour them with the color.code.* tokens) and never changes the text,
// so an editor's overlay lines up with what you type. The output is escaped HTML, safe for [innerHTML]. Internal.

const keywords = [
  'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'IN', 'IS', 'NULL', 'LIKE', 'BETWEEN', 'EXISTS', 'AS', 'DISTINCT', 'ALL', 'ANY',
  'JOIN', 'INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER', 'CROSS', 'ON', 'USING', 'GROUP', 'ORDER', 'BY', 'HAVING', 'ASC', 'DESC', 'NULLS', 'LAST',
  'FETCH', 'FIRST', 'NEXT', 'ROW', 'ROWS', 'ONLY', 'OFFSET', 'LIMIT', 'UNION', 'INTERSECT', 'MINUS', 'WITH', 'OVER', 'PARTITION',
  'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'INTERVAL', 'DAY', 'HOUR', 'MINUTE', 'SECOND', 'MONTH', 'YEAR', 'SYSDATE', 'SYSTIMESTAMP',
  'INSERT', 'INTO', 'VALUES', 'UPDATE', 'DELETE', 'MERGE', 'CREATE', 'ALTER', 'DROP', 'TABLE', 'INDEX', 'VIEW', 'USER', 'IDENTIFIED',
  'GRANT', 'REVOKE', 'TO', 'SESSION', 'SET', 'CONTAINER', 'EXEC', 'BEGIN', 'DECLARE',
];
const functions = [
  'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'ROUND', 'TRUNC', 'NVL', 'NVL2', 'COALESCE', 'DECODE', 'CAST', 'TO_CHAR', 'TO_DATE', 'TO_NUMBER',
  'UPPER', 'LOWER', 'SUBSTR', 'LENGTH', 'ABS', 'MEDIAN', 'PERCENTILE_CONT', 'RANK', 'DENSE_RANK', 'ROW_NUMBER', 'LAG', 'LEAD', 'EXTRACT', 'GREATEST', 'LEAST',
];
const SQL_TOKEN = new RegExp(
  "(--.*$|/\\*.*?\\*/)|('(?:[^']|'')*'?|\"[^\"]*\"?)" +
    `|(?<![\\w$#])(${functions.join('|')})(?=\\s*\\()` +
    `|(?<![\\w$#])(${keywords.join('|')})(?![\\w$#])` +
    '|(?<![\\w$#.])(\\d+(?:\\.\\d+)?)(?![\\w$#])',
  'gi',
);
const SHELL_TOKEN =
  /("(?:[^"\\]|\\.)*"|'[^']*')|(?<!\\)(\$\{?[A-Za-z_]\w*\}?)|(?<![\w-])(--?[a-zA-Z][\w-]*)|(?<![\w$-])(SELECT|FROM|WHERE|AND|OR|CONNECT|SPOOL|SET|EXIT|sudo|docker|curl|sqlplus|tar|install|mkdir|echo|case|esac|for|in|do|done|if|then|fi|return|Job|Command|Schedule|On fail)(?![\w-])/g;

/** Escapes text for HTML (text content: quotes need no escaping there). */
export const oporEscapeHtml = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function paint(line: string, token: RegExp, classOf: (m: RegExpMatchArray) => string): string {
  let out = '';
  let last = 0;
  for (const m of line.matchAll(token)) {
    out += oporEscapeHtml(line.slice(last, m.index)) + `<span class="${classOf(m)}">${oporEscapeHtml(m[0])}</span>`;
    last = (m.index ?? 0) + m[0].length;
  }
  return out + oporEscapeHtml(line.slice(last));
}

/** The language a code surface colours: shell scripts and commands, SQL, or none. */
export type OporCodeLanguage = 'shell' | 'sql' | 'plain';

/** Colours `code` in `language` (plain: escaped only). */
export function oporHighlight(code: string, language: OporCodeLanguage): string {
  if (language === 'sql') return oporHighlightSql(code);
  if (language === 'shell') return oporHighlightShell(code);
  return oporEscapeHtml(code);
}

/** SQL, case-insensitive, one line at a time (a block comment that spans lines is not coloured). */
export function oporHighlightSql(sql = ''): string {
  return sql
    .split('\n')
    .map((line) => paint(line, SQL_TOKEN, (m) => (m[1] ? 'c' : m[2] ? 's' : m[3] ? 'f' : m[4] ? 'k' : 'v')))
    .join('\n');
}

/** Shell scripts and commands: strings, variables, flags, a few commands and # comments. */
export function oporHighlightShell(code = ''): string {
  const shell = (t: string) => paint(t, SHELL_TOKEN, (m) => (m[1] ? 's' : m[2] ? 'v' : m[3] ? 'f' : 'k'));
  return code
    .split('\n')
    .map((line) => {
      const m = line.search(/(^|\s)#/);
      if (m < 0 || line.startsWith('#!')) return shell(line);
      const i = line.indexOf('#', m);
      return shell(line.slice(0, i)) + `<span class="c">${oporEscapeHtml(line.slice(i))}</span>`;
    })
    .join('\n');
}
