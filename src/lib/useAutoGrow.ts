import { useLayoutEffect, useRef } from 'react';
import { Platform, type TextInputInstance } from 'react-native';

/** Native multiline fields grow by themselves; a web textarea has to be sized to its text. */
export function useAutoGrow(value: string, least: number, most = Infinity, border = 0) {
  const input = useRef<TextInputInstance>(null);
  useLayoutEffect(() => {
    const node = input.current as unknown as HTMLTextAreaElement | null;
    if (Platform.OS !== 'web' || !node?.style) return;
    node.style.height = '0px';
    // scrollHeight leaves out the border on each side.
    node.style.height = `${Math.min(most, Math.max(least, node.scrollHeight + border))}px`;
  }, [value, least, most, border]);
  return input;
}
