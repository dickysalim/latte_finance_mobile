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

/** Preview only: a word in the message picks the mood. The real Solms will say what it is doing. First match wins. */
const RULES: { mood: SolmsMood; words: RegExp; reply: string }[] = [
  { mood: 'panicking', words: /\b(help|overspent|broke|panic|late|overdue|lost)\b/i, reply: 'Oh no, oh no. Deep breath. Let us look at it together.' },
  { mood: 'searching', words: /\b(find|search|where|look|receipt|statement)\b/i, reply: 'Let me dig through the papers.' },
  { mood: 'noting', words: /\b(note|remember|remind)\b/i, reply: 'Got it, writing that in my notebook.' },
  { mood: 'writing', words: /\b(add|record|spent|paid|bought|save)\b/i, reply: 'Putting it into the books now.' },
  { mood: 'greeting', words: /\b(hi|hello|hey|morning)\b/i, reply: 'Hello! Good to see you.' },
];

export function solmsAnswer(text: string): { mood: SolmsMood; reply: string } {
  const rule = RULES.find((r) => r.words.test(text));
  const reply = rule?.reply ?? 'I am listening.';
  return { mood: rule?.mood ?? 'idle', reply: `${reply} (Preview: nothing is saved.)` };
}
