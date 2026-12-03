// Stylelint rules for the opor library.
//   opor/semantic-tokens  in @opor/ui, every var(--opor-*) must be a semantic token from @opor/tokens, and components
//                         never redefine an --opor-* token (they may keep private custom properties: --_name).
//   opor/no-styles        @opor/primitives are headless: any style file there is an error.
//   opor/no-side-bar      never mark the active or selected item with a coloured bar on its start side: no
//                         border-left / border-inline-start, no inset box-shadow that only moves along x.
//   opor/easing           in transition and animation shorthands, only linear, ease or var(--opor-motion-easing-*).
import stylelint from 'stylelint';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { createPlugin, utils } = stylelint;
const workspace = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const tokensJson = resolve(workspace, 'dist/packages/tokens/tokens.json');

let names = null;
function semanticNames() {
  if (names) return names;
  if (!existsSync(tokensJson)) throw new Error('opor/semantic-tokens: build the tokens first (pnpm nx build tokens)');
  const json = JSON.parse(readFileSync(tokensJson, 'utf8'));
  names = new Set([...Object.keys(json.light), ...Object.keys(json.dark)]);
  return names;
}

const tokensRule = 'opor/semantic-tokens';
const tokensMessages = utils.ruleMessages(tokensRule, {
  unknown: (name) => `"${name}" is not a semantic token of @opor/tokens (primitives and made-up names are not allowed)`,
  redefined: (name) => `Do not redefine the token "${name}" in a component; use a private property (--_name)`,
});
const semanticTokens = createPlugin(tokensRule, (enabled) => (root, result) => {
  if (!enabled) return;
  const known = semanticNames();
  root.walkDecls((decl) => {
    if (decl.prop.startsWith('--opor-')) {
      utils.report({ ruleName: tokensRule, result, node: decl, message: tokensMessages.redefined(decl.prop), word: decl.prop });
    }
    for (const match of decl.value.matchAll(/var\(\s*(--opor-[a-z0-9-]+)/g)) {
      if (!known.has(match[1])) {
        utils.report({ ruleName: tokensRule, result, node: decl, message: tokensMessages.unknown(match[1]), word: match[1] });
      }
    }
  });
});
semanticTokens.ruleName = tokensRule;
semanticTokens.messages = tokensMessages;

const noStylesRule = 'opor/no-styles';
const noStylesMessages = utils.ruleMessages(noStylesRule, {
  rejected: 'Primitives are headless: no styles. Put them in the @opor/ui component.',
});
const noStyles = createPlugin(noStylesRule, (enabled) => (root, result) => {
  if (!enabled) return;
  utils.report({ ruleName: noStylesRule, result, node: root, message: noStylesMessages.rejected });
});
noStyles.ruleName = noStylesRule;
noStyles.messages = noStylesMessages;

// Splits a value on the commas that are not inside parentheses
function layers(value) {
  const out = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < value.length; i++) {
    if (value[i] === '(') depth++;
    else if (value[i] === ')') depth--;
    else if (value[i] === ',' && depth === 0) {
      out.push(value.slice(start, i));
      start = i + 1;
    }
  }
  out.push(value.slice(start));
  return out.map((l) => l.trim());
}

// The space-separated parts of a layer, keeping var(…) and calc(…) whole
function parts(layer) {
  return layer.match(/[a-z-]+\([^()]*(\([^()]*\)[^()]*)*\)|[^\s]+/gi) ?? [];
}

const isZero = (part) => /^-?0([a-z%]*)?$/i.test(part);
const isLength = (part) => /^-?[\d.]/.test(part) || /^(var|calc|min|max|clamp)\(/i.test(part);

const sideBarRule = 'opor/no-side-bar';
const sideBarMessages = utils.ruleMessages(sideBarRule, {
  border: (prop) => `No "${prop}": an active or selected item is never marked with a bar on its start side. Use the background, the text weight or colour, or a check.`,
  shadow: () => 'No inset box-shadow offset only along x (a start-side bar). Use the background, the text weight or colour, or a check.',
});
const noSideBar = createPlugin(sideBarRule, (enabled) => (root, result) => {
  if (!enabled) return;
  root.walkDecls((decl) => {
    const prop = decl.prop.toLowerCase();
    if (/^border-(left|inline-start)(-|$)/.test(prop)) {
      utils.report({ ruleName: sideBarRule, result, node: decl, message: sideBarMessages.border(decl.prop), word: decl.prop });
      return;
    }
    if (prop !== 'box-shadow' && !prop.startsWith('--_')) return;
    for (const layer of layers(decl.value)) {
      const p = parts(layer);
      if (!p.some((x) => x.toLowerCase() === 'inset')) continue;
      // The offsets: lengths, or var()/calc() that are not a colour
      const lengths = p.filter((x) => x.toLowerCase() !== 'inset' && isLength(x) && !/^(var\(--opor-color-|color-mix\()/i.test(x));
      if (lengths.length >= 2 && !isZero(lengths[0]) && isZero(lengths[1])) {
        utils.report({ ruleName: sideBarRule, result, node: decl, message: sideBarMessages.shadow(), word: layer });
      }
    }
  });
});
noSideBar.ruleName = sideBarRule;
noSideBar.messages = sideBarMessages;

const easingRule = 'opor/easing';
const easingMessages = utils.ruleMessages(easingRule, {
  rejected: (word) => `"${word}": use linear, ease or a motion token (var(--opor-motion-easing-*))`,
});
const EASING_KEYWORDS = /^(ease-in|ease-out|ease-in-out|step-start|step-end)$/i;
const easing = createPlugin(easingRule, (enabled) => (root, result) => {
  if (!enabled) return;
  root.walkDecls(/^(transition|animation)$/i, (decl) => {
    for (const layer of layers(decl.value)) {
      for (const part of parts(layer)) {
        const bad = EASING_KEYWORDS.test(part) || /^steps\(/i.test(part) || /^var\(--opor-(?!motion-easing-)[a-z0-9-]*easing/i.test(part);
        if (bad) utils.report({ ruleName: easingRule, result, node: decl, message: easingMessages.rejected(part), word: part });
      }
    }
  });
});
easing.ruleName = easingRule;
easing.messages = easingMessages;

export default [semanticTokens, noStyles, noSideBar, easing];
