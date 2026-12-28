/**
 * Local ESLint plugin: bans filler phrases and em dashes in user-facing copy.
 *
 * Rule IDs:
 * - `no-ai-slop/no-ai-slop` flags phrases listed in `banned-phrases.json`.
 * - `no-ai-slop/no-em-dash` flags the em dash character in source copy.
 */
import { readFileSync } from 'node:fs';

const phrases = JSON.parse(readFileSync(new URL('./banned-phrases.json', import.meta.url), 'utf8'));

/**
 * Scans a string for banned phrases and reports each match.
 *
 * @param {import('eslint').Rule.RuleContext} context - ESLint rule context.
 * @param {import('estree').Node} node - AST node that owns the text.
 * @param {string} text - Text content to inspect.
 * @returns {void}
 */
function checkBannedPhrases(context, node, text) {
  const lower = text.toLowerCase();
  for (const { phrase, alternative } of phrases) {
    if (lower.includes(phrase.toLowerCase())) {
      context.report({ node, messageId: 'banned', data: { phrase, alternative } });
    }
  }
}

/** @type {import('eslint').Rule.RuleModule} */
const noAiSlop = {
  meta: {
    type: 'suggestion',
    docs: { description: 'Disallow filler phrases in user-facing copy.' },
    schema: [],
    messages: {
      banned: 'Avoid "{{phrase}}". {{alternative}}',
    },
  },
  create(context) {
    return {
      Literal(node) {
        if (typeof node.value === 'string') checkBannedPhrases(context, node, node.value);
      },
      TemplateElement(node) {
        checkBannedPhrases(context, node, node.value.cooked ?? node.value.raw ?? '');
      },
      JSXText(node) {
        checkBannedPhrases(context, node, node.value);
      },
    };
  },
};

/** @type {import('eslint').Rule.RuleModule} */
const noEmDash = {
  meta: {
    type: 'suggestion',
    docs: { description: 'Disallow em dashes in user-facing copy.' },
    schema: [],
    messages: {
      dash: 'Do not use em dashes in copy. Use a period, comma, or colon instead.',
    },
  },
  create(context) {
    const check = (node, text) => {
      if (text.includes('\u2014')) context.report({ node, messageId: 'dash' });
    };
    return {
      Literal(node) {
        if (typeof node.value === 'string') check(node, node.value);
      },
      TemplateElement(node) {
        check(node, node.value.cooked ?? node.value.raw ?? '');
      },
      JSXText(node) {
        check(node, node.value);
      },
    };
  },
};

export default {
  rules: {
    'no-ai-slop': noAiSlop,
    'no-em-dash': noEmDash,
  },
};
