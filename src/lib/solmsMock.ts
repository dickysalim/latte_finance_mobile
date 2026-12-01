/** What Solms is doing, shown on his stage above the chat. */
export type SolmsMood = 'idle' | 'greeting' | 'panicking' | 'noting' | 'writing' | 'searching';

export const MOOD_CAPTION: Record<SolmsMood, string> = {
  idle: 'Solms is listening',
  greeting: 'Solms says hello',
  panicking: 'Solms is panicking',
  noting: 'Solms is taking notes',
  writing: 'Solms is writing it into the app',
  searching: 'Solms is searching documents',
};

/** A word in the message picks the mood while Solms works on the reply. First match wins. */
const RULES: { mood: SolmsMood; words: RegExp }[] = [
  { mood: 'panicking', words: /\b(help|overspent|broke|panic|late|overdue|lost)\b/i },
  { mood: 'searching', words: /\b(find|search|where|look|receipt|statement)\b/i },
  { mood: 'noting', words: /\b(note|remember|remind)\b/i },
  { mood: 'writing', words: /\b(add|record|spent|paid|bought|save)\b/i },
  { mood: 'greeting', words: /\b(hi|hello|hey|morning)\b/i },
];

export const solmsMood = (text: string): SolmsMood => RULES.find((r) => r.words.test(text))?.mood ?? 'idle';
