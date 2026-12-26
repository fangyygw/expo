import officialRouter from 'expo-router/app.plugin.js';
import withRouter from '../../../app.plugin.js';

describe(withRouter, () => {
  it('merges router options into extra.router including harmony asyncRoutes', () => {
    const config = withRouter(
      {
        name: 'test-app',
        slug: 'test-app',
        extra: { existing: true },
      },
      {
        origin: 'https://example.com',
        platformRoutes: true,
        asyncRoutes: {
          harmony: 'development',
          android: 'development',
          ios: 'development',
          web: 'production',
        },
      }
    );

    expect(config.extra).toEqual({
      existing: true,
      router: {
        origin: 'https://example.com',
        platformRoutes: true,
        asyncRoutes: {
          harmony: 'development',
          android: 'development',
          ios: 'development',
          web: 'production',
        },
      },
    });
  });

  it('validates invalid options against schema', () => {
    expect(() =>
      withRouter(
        {
          name: 'test-app',
          slug: 'test-app',
        },
        {
          // @ts-expect-error testing invalid schema value
          platformRoutes: 'yes',
        }
      )
    ).toThrow();
  });

  it('registers iOS mods without modifying Android/Harmony native mods', () => {
    const config = officialRouter({
      name: 'test-app',
      slug: 'test-app',
    });

    expect(config.mods?.ios?.infoPlist).toBeDefined();
    expect(config.mods?.ios?.podfile).toBeDefined();
    expect(config.mods?.android).toBeUndefined();
    expect((config.mods as Record<string, unknown> | undefined)?.harmony).toBeUndefined();
  });
});
