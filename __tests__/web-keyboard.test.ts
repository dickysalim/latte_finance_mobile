import { renderHook, act } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { useWebKeyboardInset } from '@/lib/useWebKeyboardInset';

describe('useWebKeyboardInset on the web', () => {
  const os = Platform.OS;
  const listeners: Record<string, () => void> = {};
  const view = {
    height: 800,
    offsetTop: 0,
    addEventListener: (name: string, fn: () => void) => {
      listeners[name] = fn;
    },
    removeEventListener: () => {},
  };
  const scrollTo = jest.fn();
  const globals = globalThis as any;
  const before = { window: globals.window, document: globals.document };

  beforeAll(() => {
    jest.useFakeTimers();
    Platform.OS = 'web';
    globals.window = { visualViewport: view, scrollTo, scrollY: 0 };
    globals.document = { documentElement: { clientHeight: 800 }, addEventListener: () => {}, removeEventListener: () => {}, activeElement: null };
    globals.HTMLInputElement = class {};
    globals.HTMLTextAreaElement = class {};
  });

  afterAll(() => {
    jest.useRealTimers();
    Platform.OS = os;
    Object.assign(globals, before);
  });

  it('moves the page once when the keyboard opens, not on every pan after', async () => {
    const { result } = await renderHook(() => useWebKeyboardInset());
    view.height = 500;
    view.offsetTop = 200;
    await act(async () => {
      listeners.resize();
      jest.runAllTimers();
    });
    expect(result.current).toBe(300);
    expect(scrollTo).toHaveBeenCalledTimes(1);

    await act(async () => {
      listeners.scroll();
      listeners.scroll();
      jest.runAllTimers();
    });
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });
});
