/**
 * Stylelint enforces the AuthorCraft design anchors:
 * no raw colors, no decorative gradients, no glassmorphism, no blur.
 * Token definitions in `src/styles/tokens.css` are generated and ignored.
 */
export default {
  ignoreFiles: ['src/styles/tokens.css', 'dist/**', 'coverage/**', 'src-tauri/**'],
  rules: {
    'color-no-hex': true,
    'color-named': 'never',
    'function-disallowed-list': [
      'rgb',
      'rgba',
      'hsl',
      'hsla',
      'oklch',
      'lab',
      'linear-gradient',
      'radial-gradient',
      'conic-gradient',
      'blur',
    ],
    'property-disallowed-list': ['backdrop-filter'],
    'declaration-property-value-disallowed-list': {
      'font-family': ['/^(?!var\\(--font-family-)/'],
    },
  },
};
