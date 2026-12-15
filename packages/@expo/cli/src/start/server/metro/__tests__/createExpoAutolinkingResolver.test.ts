import {
  _dependenciesToRegex,
  createAutolinkingModuleResolver,
} from '../createExpoAutolinkingResolver';

it.each(['react-native-reanimated', 'react-native-worklets'])(
  'lets the Harmony adapter resolve its own %s and keeps mobile resolution sticky',
  (name) => {
    const description = {
      moduleTestRe: _dependenciesToRegex([name]),
      resolvedModulePaths: { [name]: '/app/node_modules/' + name },
      moduleNameRewrites: {},
    };
    const strict = jest.fn(() => ({ type: 'sourceFile' as const, filePath: 'mobile' }));
    const resolve = createAutolinkingModuleResolver(
      {
        harmony: { ...description, platform: 'harmony' },
        android: { ...description, platform: 'android' },
        ios: { ...description, platform: 'ios' },
      },
      { getStrictResolver: () => strict }
    )!;
    const context = {} as Parameters<typeof resolve>[0];
    expect(resolve(context, name, 'harmony')).toBeNull();
    expect(resolve(context, name + '/src/index', 'harmony')).toBeNull();
    expect(strict).not.toHaveBeenCalled();
    for (const platform of ['android', 'ios']) {
      expect(resolve(context, name, platform)).toMatchObject({ filePath: 'mobile' });
    }
  }
);

// NOTE(@kitten): This tests converting and matching dependencies from a generated regex
// To see a more complete test for `createStickyModuleResolver` itself, see: withMetroMultiPlatform.test.ts
describe(_dependenciesToRegex, () => {
  it.each([
    // Positive tests: dependencyName, input, [match1, match2]
    ['react', 'react', ['react', '']],
    ['react-dom', 'react-dom', ['react-dom', '']],
    ['react-dom', 'react-dom/test', ['react-dom', '/test']],
    ['@babel/runtime', '@babel/runtime', ['@babel/runtime', '']],
    ['@babel/runtime', '@babel/runtime/helpers/test', ['@babel/runtime', '/helpers/test']],
    ['library.js', 'library.js', ['library.js', '']],
    ['library.js', 'library.js/test', ['library.js', '/test']],
    ['a_dep', 'a_dep', ['a_dep', '']],

    // Negative tests: dependencyName, input, `null`
    ['react', 'react-dom', null],
    ['react-dom', './react-dom', null],
    ['react-dom', '/react-dom', null],
    ['@babel/runtime', '@babel/helpers', null],
    ['@babel/runtime', '@babel/helpers/test', null],
    ['library.js', 'anything', null],
  ])('expect dependency %s with match "%s" to output `%s`', (dependencyName, input, match) => {
    const re = _dependenciesToRegex([dependencyName]);
    let exec = re.exec(input);
    if (match !== null) {
      expect(exec?.[0]).toEqual(input);
      expect(exec?.[1]).toEqual(match[0]);
      expect(exec?.[2]).toEqual(match[1]);
      exec = re.exec('');
      expect(exec).toEqual(null);
    } else {
      expect(exec).toEqual(null);
    }
  });
});
