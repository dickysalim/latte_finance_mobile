import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, type ScrollViewInstance, type TextInputInstance } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { askSolms, SOLMS_MESSAGE_MAX } from '@/api';
import { ChevronIcon } from '@/components/icons';
import { SolmsStage, STAGE_OVERLAP } from '@/components/solms-stage';
import { ThemedText } from '@/components/themed-text';
import { solmsMood, type SolmsMood } from '@/lib/solmsMock';
import { useKeyboardOpen } from '@/lib/useKeyboardOpen';
import { useWebKeyboardInset } from '@/lib/useWebKeyboardInset';
import { controlHeight, fontFamily, maxContentWidth, palette, radius, spacing, stickyBottom, type, roundButton } from '@/theme';
import { useGoBack } from '@/lib/useGoBack';

type Message = { id: number; from: 'solms' | 'me'; text: string };

const GREETING: Message = { id: 0, from: 'solms', text: 'Hi, I am Solms. Soon you can log receipts and ask about your money here.' };
/** How long Solms keeps acting before he goes back to listening. */
const ACT_MS = 4000;
/** The chat field grows with its text up to this height, then scrolls. */
const FIELD_MAX = 132;
/** Prototype only: buttons to see each of his moods without typing. */
const PREVIEW: { mood: SolmsMood; label: string }[] = [
  { mood: 'greeting', label: 'Greet' },
  { mood: 'panicking', label: 'Panic' },
  { mood: 'noting', label: 'Note' },
  { mood: 'writing', label: 'Write' },
  { mood: 'searching', label: 'Search' },
];

/** Full page chat with Solms, with his stage on top. Messages go to the agent through the API. */
export default function SolmsChatScreen() {
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const thread = useRef<ScrollViewInstance>(null);
  const input = useRef<TextInputInstance>(null);
  const rest = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [messages, setMessages] = useState<Message[]>([GREETING]);
  const [draft, setDraft] = useState('');
  const [mood, setMood] = useState<SolmsMood>('greeting');
  const [focused, setFocused] = useState(false);
  const keyboard = useKeyboardOpen(focused);
  const covered = useWebKeyboardInset();
  const [waiting, setWaiting] = useState(false);
  const blocked = waiting || draft.trim() === '';

  function act(next: SolmsMood) {
    if (rest.current) clearTimeout(rest.current);
    setMood(next);
    rest.current = next === 'idle' ? null : setTimeout(() => setMood('idle'), ACT_MS);
  }

  useEffect(() => {
    rest.current = setTimeout(() => setMood('idle'), ACT_MS);
    return () => {
      if (rest.current) clearTimeout(rest.current);
    };
  }, []);

  // Native multiline fields grow by themselves; a web textarea has to be sized to its text.
  useLayoutEffect(() => {
    const node = input.current as unknown as HTMLTextAreaElement | null;
    if (Platform.OS !== 'web' || !node?.style) return;
    node.style.height = '0px';
    // scrollHeight leaves out the 1px border on each side.
    node.style.height = `${Math.min(FIELD_MAX, Math.max(controlHeight, node.scrollHeight + 2))}px`;
  }, [draft]);

  async function send() {
    const text = draft.trim();
    if (!text || waiting) return;
    setMessages((list) => [...list, { id: list.length, from: 'me', text }]);
    setDraft('');
    setWaiting(true);
    act(solmsMood(text));
    // Keep the keyboard up for the next message: the web drops focus on Return and on the Send button.
    setTimeout(() => input.current?.focus(), 0);
    let reply: string;
    try {
      reply = await askSolms(text);
    } catch (error) {
      reply = error instanceof Error ? error.message : 'Something went wrong';
    }
    setMessages((list) => [...list, { id: list.length, from: 'solms', text: reply }]);
    setWaiting(false);
  }

  // The chat box sits 46px above the bottom; with the keyboard up it keeps 8px from the keyboard.
  const paddingBottom = keyboard ? spacing.sm : Math.max(0, stickyBottom - insets.bottom);

  return (
    <SafeAreaView edges={keyboard ? ['left', 'right'] : ['bottom', 'left', 'right']} style={styles.safe}>
      <KeyboardAvoidingView style={[styles.flex, covered > 0 && { paddingBottom: covered }]} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
        <View>
          <SolmsStage mood={mood} topInset={insets.top} />
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={goBack} hitSlop={8} style={[styles.back, { top: insets.top + spacing.sm }]}>
            <ChevronIcon color={palette.textHeading} direction="left" />
          </Pressable>
        </View>

        {/* The chat is a sheet with rounded top corners, lying over the bottom of Solms' window. */}
        <View style={styles.sheet}>
          {keyboard ? null : (
            <View style={styles.preview}>
              {PREVIEW.map((p) => (
                <Pressable
                  key={p.mood}
                  accessibilityRole="button"
                  accessibilityLabel={`Preview ${p.label}`}
                  onPress={() => act(p.mood)}
                  style={[styles.chip, mood === p.mood && styles.chipOn]}
                >
                  <ThemedText style={styles.chipText}>{p.label}</ThemedText>
                </Pressable>
              ))}
            </View>
          )}

          <ScrollView
            ref={thread}
            style={styles.flex}
            contentContainerStyle={styles.thread}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() => thread.current?.scrollToEnd({ animated: true })}
          >
            {messages.map((m) => (
              <View key={m.id} style={[styles.bubble, m.from === 'me' ? styles.mine : styles.theirs]}>
                <ThemedText style={[styles.bubbleText, m.from === 'me' && styles.mineText]}>{m.text}</ThemedText>
              </View>
            ))}
            {waiting ? (
              <View accessibilityLabel="Solms is replying" style={[styles.bubble, styles.theirs]}>
                <ThemedText style={styles.bubbleText}>…</ThemedText>
              </View>
            ) : null}
          </ScrollView>
        </View>

        <View style={[styles.footer, { paddingBottom }]}>
          <View style={styles.composer}>
            <TextInput
              ref={input}
              accessibilityLabel="Message"
              placeholder="Message Solms"
              placeholderTextColor={palette.textPlaceholder}
              selectionColor={palette.primary}
              value={draft}
              maxLength={SOLMS_MESSAGE_MAX}
              onChangeText={setDraft}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              multiline
              rows={1}
              onSubmitEditing={send}
              // Web: a multiline field would take Enter as a new line. Enter sends; Shift+Enter is the new line.
              onKeyPress={(e) => {
                const key = e.nativeEvent as unknown as { key: string; shiftKey?: boolean; isComposing?: boolean };
                if (Platform.OS !== 'web' || key.key !== 'Enter' || key.shiftKey || key.isComposing) return;
                e.preventDefault();
                send();
              }}
              submitBehavior="submit"
              // The web version of the input does not know submitBehavior yet; this is its way to keep focus.
              blurOnSubmit={false}
              returnKeyType="send"
              style={[styles.input, focused && styles.inputFocused]}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send"
              accessibilityState={{ disabled: blocked }}
              disabled={blocked}
              onPress={send}
              style={[styles.send, blocked && styles.sendOff]}
            >
              <ThemedText style={styles.sendText}>Send</ThemedText>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.background },
  flex: { flex: 1 },
  sheet: {
    flex: 1,
    marginTop: -STAGE_OVERLAP,
    paddingTop: spacing.sm,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderCurve: 'continuous',
    backgroundColor: palette.background,
    boxShadow: '0 -6px 16px rgba(0, 0, 0, 0.08)',
  },
  back: { ...roundButton, position: 'absolute', left: spacing.sm },
  preview: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xs },
  chip: { paddingVertical: 2, paddingHorizontal: spacing.sm, borderRadius: radius.full, borderWidth: 1, borderColor: palette.border },
  chipOn: { borderColor: palette.brand, backgroundColor: palette.brandTint },
  chipText: { fontFamily: fontFamily.bodyMedium, fontSize: 11, lineHeight: 16, color: palette.textHeading },
  thread: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: spacing.sm },
  bubble: { maxWidth: '86%', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 14, borderCurve: 'continuous' },
  bubbleText: { fontSize: 13, lineHeight: 18 },
  theirs: { alignSelf: 'flex-start', backgroundColor: palette.surfacePressed },
  mine: { alignSelf: 'flex-end', backgroundColor: palette.brand },
  mineText: { color: palette.onBrand },
  // Its own background, so the sheet's shadow does not show as a line above the field.
  footer: { alignItems: 'center', paddingHorizontal: spacing.md, backgroundColor: palette.background },
  composer: { width: '100%', maxWidth: maxContentWidth, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: controlHeight,
    maxHeight: FIELD_MAX,
    paddingHorizontal: spacing.md,
    // 12 above and below one 22px line, inside the 1px border, makes the 48px control height.
    paddingVertical: 12,
    lineHeight: 22,
    textAlignVertical: 'center',
    borderRadius: controlHeight / 2,
    borderWidth: 1,
    borderColor: palette.borderStrong,
    backgroundColor: palette.surface,
    fontFamily: fontFamily.body,
    fontSize: type.input.fontSize,
    color: palette.textHeading,
    // Web: the border shows focus, not the browser's own ring.
    outlineStyle: 'solid',
    outlineWidth: 0,
  },
  inputFocused: { borderColor: palette.primary },
  send: { height: controlHeight, paddingHorizontal: spacing.lg, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: palette.brand },
  sendOff: { opacity: 0.4 },
  sendText: { ...type.button, color: palette.onBrand },
});
