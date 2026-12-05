import { useNavigation, usePreventRemove } from 'expo-router';
import { useRef, useState } from 'react';

import { Button } from '@/components/button';
import { Sheet } from '@/components/sheet';
import { ThemedText } from '@/components/themed-text';
import { useGoBack } from './useGoBack';

/** Asks before leaving a page with changes that are not saved: its own Back, a swipe, the phone's Back or the browser's. */
export function useLeaveGuard(dirty: boolean) {
  const goBack = useGoBack();
  const navigation = useNavigation();
  // What to do if the changes may be thrown away.
  const [leaving, setLeaving] = useState<(() => void) | null>(null);
  const free = useRef(false);

  usePreventRemove(dirty, ({ data }) => {
    if (free.current) navigation.dispatch(data.action);
    else setLeaving(() => () => navigation.dispatch(data.action));
  });

  return {
    back: () => (dirty && !free.current ? setLeaving(() => goBack) : goBack()),
    /** Nothing left to lose, for example once saved: the next leave goes straight through. */
    done: () => {
      free.current = true;
    },
    sheet: leaving ? (
      <Sheet title="Discard changes?" onClose={() => setLeaving(null)}>
        <ThemedText>What you changed on this page is not saved.</ThemedText>
        <Button
          title="Discard"
          variant="danger"
          onPress={() => {
            free.current = true;
            setLeaving(null);
            leaving();
          }}
        />
        <Button title="Keep editing" variant="ghost" onPress={() => setLeaving(null)} />
      </Sheet>
    ) : null,
  };
}
