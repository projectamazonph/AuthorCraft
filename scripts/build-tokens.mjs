/**
 * Builds `src/styles/tokens.css` from `tokens/authorcraft.tokens.json`.
 *
 * Run with `pnpm tokens:build`. The generated stylesheet is committed so the
 * app and CI do not need to rebuild tokens before every type-check.
 */
import StyleDictionary from 'style-dictionary';
import { fileHeader, formattedVariables } from 'style-dictionary/utils';

StyleDictionary.registerFormat({
  name: 'authorcraft/css-tokens',
  format: async ({ dictionary, file }) => {
    const header = await fileHeader({ file });
    return (
      header +
      ':root {\n' +
      formattedVariables({ format: 'css', dictionary, outputReferences: false, sort: 'name' }) +
      '\n}\n'
    );
  },
});

const sd = new StyleDictionary({
  source: ['tokens/**/*.tokens.json'],
  log: { verbosity: 'default' },
  platforms: {
    css: {
      transforms: ['name/kebab'],
      buildPath: 'src/styles/',
      files: [
        {
          destination: 'tokens.css',
          format: 'authorcraft/css-tokens',
        },
      ],
    },
  },
});

await sd.buildAllPlatforms();
