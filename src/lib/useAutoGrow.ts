import { useLayoutEffect, useRef } from 'react';
import { Platform, type TextInputInstance } from 'react-native';

/** Native multiline fields grow by themselves; a web textarea has to be sized to its text. */
export function useAutoGrow(value: string, least: number, most = Infinity, border = 0) {
  const input = useRef<TextInputInstance>(null);
  const before = useRef('');
  useLayoutEffect(() => {
    const added = before.current !== '' && value.startsWith(before.current);
    before.current = value;
    const node = input.current as unknown as HTMLTextAreaElement | null;
    if (Platform.OS !== 'web' || !node?.style) return;
    // Text added at the end can only make the field taller: one reading says whether it did. Anything else is
    // measured from nothing, which lays the page out twice.
    if (added && node.style.height && node.scrollHeight + border <= parseFloat(node.style.height)) return;
    node.style.height = '0px';
    // scrollHeight leaves out the border on each side.
    node.style.height = `${Math.min(most, Math.max(least, node.scrollHeight + border))}px`;
  }, [value, least, most, border]);
  return input;
}
