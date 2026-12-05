import * as Haptics from 'expo-haptics';

// A phone or browser without a motor just stays quiet.
const quiet = (run: () => Promise<void>) => () => void run().catch(() => {});

/** For a choice that moves: a month, Balance or Worth, a tab. */
export const selectionFeel = quiet(() => Haptics.selectionAsync());
/** For something that opens, loads, hides or lands. One per action. */
export const lightFeel = quiet(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
