jest.mock('react-native',()=>({Linking:{openURL:jest.fn(),canOpenURL:jest.fn()}}));
jest.mock('../ExpoLinking', () => ({
  __esModule: true,
  default: {
    canOpenOwnURL: jest.fn(),
    getLinkingURL: jest.fn(),
    addListener: jest.fn(),
  },
}));

import { Linking } from 'react-native';

import ExpoLinking from '../ExpoLinking';
import RNLinkingHarmony from '../RNLinking.harmony';

const mockCanOpenOwnURL = ExpoLinking.canOpenOwnURL as jest.Mock;

describe('RNLinking.harmony', () => {
  let canOpenURLSpy: jest.SpyInstance;
  let openURLSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    canOpenURLSpy = jest.spyOn(Linking, 'canOpenURL');
    openURLSpy = jest.spyOn(Linking, 'openURL');
  });

  afterEach(() => {
    canOpenURLSpy.mockRestore();
    openURLSpy.mockRestore();
  });

  it('returns true immediately when URL matches own ability skills', async () => {
    mockCanOpenOwnURL.mockReturnValue(true);

    await expect(RNLinkingHarmony.canOpenURL('expoexample:///')).resolves.toBe(true);
    expect(mockCanOpenOwnURL).toHaveBeenCalledWith('expoexample:///');
    expect(canOpenURLSpy).not.toHaveBeenCalled();
  });

  it('delegates to React Native Linking.canOpenURL for external schemes', async () => {
    mockCanOpenOwnURL.mockReturnValue(false);
    canOpenURLSpy.mockResolvedValue(true);

    await expect(RNLinkingHarmony.canOpenURL('mailto:test@example.com')).resolves.toBe(true);
    expect(canOpenURLSpy).toHaveBeenCalledWith('mailto:test@example.com');
  });

  it('returns false when RNOH rejects on a malformed URI', async () => {
    mockCanOpenOwnURL.mockReturnValue(false);
    canOpenURLSpy.mockRejectedValue(new Error('Invalid uri string'));

    await expect(RNLinkingHarmony.canOpenURL('not a valid url')).resolves.toBe(false);
  });

  it('rethrows querySchemes guidance errors in debug mode', async () => {
    mockCanOpenOwnURL.mockReturnValue(false);
    canOpenURLSpy.mockRejectedValue(
      new Error('URL scheme myapp is not in querySchemes in the module.json5 file')
    );

    await expect(RNLinkingHarmony.canOpenURL('myapp://test')).rejects.toThrow('querySchemes');
  });

  it('returns true from openURL after native startAbility resolves void', async () => {
    openURLSpy.mockResolvedValue(undefined);

    await expect(RNLinkingHarmony.openURL('expoexample:///')).resolves.toBe(true);
    expect(openURLSpy).toHaveBeenCalledWith('expoexample:///');
  });
});
