import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Animated, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, type ScrollViewInstance, type ViewStyle } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { askSolms, cancelProposal, confirmProposal, listAccounts, type Account, onAccountsChanged, solmsHistory, swapProposal, uploadSolmsPhoto, SOLMS_MESSAGE_MAX, type SolmsAnswer, type SolmsMessage, type SolmsProposal } from '@/api';
import { ChevronIcon, PlusIcon, SendIcon, SoundIcon } from '@/components/icons';
import { MOODS, type Mood } from '@/components/king-sol/art';
import { Dialogue } from '@/components/king-sol/dialogue';
import { ProposalCard } from '@/components/proposal-card';
import { ThemedText } from '@/components/themed-text';
import { Emphasis, parts } from '@/lib/emphasis';
import { pickPhoto } from '@/lib/pickPhoto';
import { useAutoGrow } from '@/lib/useAutoGrow';
import { useLoaded } from '@/lib/useLoaded';
import { useKingSol } from '@/lib/useKingSol';
import { playSound } from '@/lib/sound';
import { useMute } from '@/lib/useMute';
import { useKeyboardOpen } from '@/lib/useKeyboardOpen';
import { useRise } from '@/lib/useRise';
import { useStickToBottom } from '@/lib/useStickToBottom';
import { KEYBOARD_EASE, KEYBOARD_MS, web } from '@/lib/webMotion';
import { useWebKeyboardInset } from '@/lib/useWebKeyboardInset';
import { controlHeight, fontFamily, maxContentWidth, palette, radius, spacing, stickyBottom, roundButton } from '@/theme';
import { useGoBack } from '@/lib/useGoBack';

type Message = { id: string; from: 'solms' | 'me'; text: string; photo?: string; proposals?: SolmsProposal[] };

const GREETING = 'Halo, aku King Sol. Ceritakan saja: habis belanja, dapat uang, atau pindah saldo.';
const WELCOME_BACK = 'Selamat datang kembali. Mau catat apa kali ini?';
const FAILED = 'Ada yang salah. Coba lagi ya.';
/** Within this many points of the top, the next older page loads. */
const NEAR_TOP = 40;
// Past photos are not loaded again: the stored mark becomes a word.
const fromHistory = (m: SolmsMessage): Message => ({ id: `h${m.id}`, from: m.from, proposals: m.proposals, text: m.from === 'me' ? m.text.replace(/^\[photo\]/, '📷 Photo') : m.text });
/** The stamp lands before Solms speaks. */
const AFTER_STAMP_MS = 600;
/** History kept clear under him, so the newest message rests above his head. */
const CLEAR = 102;
/** Web: a press on the Send button leaves the focus, and so the keyboard, with the message field. */
const KEEP_FOCUS = web ? { onMouseDown: (e: { preventDefault: () => void }) => e.preventDefault() } : {};
/** Web: the gap under the chat box changes in step with the keyboard's slide. */
const FOOTER_SLIDE = { transitionProperty: 'padding-bottom', transitionDuration: `${KEYBOARD_MS}ms`, transitionTimingFunction: KEYBOARD_EASE } as ViewStyle;
/** A question about plans makes him search, anything else makes him think. */
const workingFace = (text: string): Mood => (/budget|bill|due|how much|anggaran|tagihan|jatuh tempo|berapa/i.test(text) ? 'search' : 'ponder');
/** A bare yes or no answers the one waiting card without asking the model. */
const YES = /^(yes|ok|okay|sure|save|save it|confirm|iya|ya|simpan)[.! ]*$/i;
const NO = /^(no|never ?mind|cancel|cancel it|drop it|batal|ga jadi|gak jadi)[.! ]*$/i;
const faceOf = (answer: SolmsAnswer): Mood => MOODS.find((m) => m === answer.mood) ?? (answer.proposals?.length ? 'notes' : 'idle');
/** The chat field grows with its text up to this height, then scrolls. */
const FIELD_MAX = 132;
/** Bubbles and the field share one text size. */
const CHAT_FONT = 13;

/** Full page chat with King Sol, who stands over the message field. Messages go to the agent through the API. */
export default function SolmsChatScreen() {
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const thread = useRef<ScrollViewInstance>(null);
  useStickToBottom(thread);
  // What was said now, and the pages of the past chat above it.
  const [messages, setMessages] = useState<Message[]>([]);
  const [past, setPast] = useState<Message[]>([]);
  const oldest = useRef<number | undefined>(undefined);
  const more = useRef(false);
  const loading = useRef(false);
  // Where the thread is, to keep the same bubbles on screen when older ones are added above.
  const view = useRef({ offset: 0, height: 0, below: 0 });
  const prepended = useRef(false);
  const nextId = useRef(0);
  const [draft, setDraft] = useState('');
  // The field has a 1px border above and below.
  const input = useAutoGrow(draft, controlHeight, FIELD_MAX, 2);
  const sol = useKingSol();
  const [muted, toggleMute] = useMute();
  // What each account holds, for the cards.
  const { data: accounts } = useLoaded(listAccounts, onAccountsChanged);
  // The line in his box. It joins the chat once the person says something.
  const [spoken, setSpoken] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const keyboard = useKeyboardOpen(focused);
  const covered = useWebKeyboardInset();
  const [waiting, setWaiting] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const blocked = waiting || (draft.trim() === '' && !photo);
  // While it is in his box, a line's words are not repeated in the chat.
  const inChat = (m: Message) => !!(m.id !== spoken && m.text) || !!m.photo || !!m.proposals?.length;
  // Only what is really added rises: a line still in his box adds nothing, and would send the card above it jumping.
  const { ref: stack, onLayout: onStack, style: rising } = useRise(messages.filter(inChat).length);

  async function attach() {
    if (photo) return setPhoto(null);
    try {
      setPhoto(await pickPhoto());
    } catch {
      say({ reply: 'Foto itu tidak bisa kubuka.' }, 'sad');
    }
  }

  /** Rewrites one card, wherever it is. */
  function change(id: string, to: (p: SolmsProposal) => SolmsProposal) {
    const apply = (list: Message[]) => list.map((m) => (m.proposals?.some((p) => p.id === id) ? { ...m, proposals: m.proposals.map((p) => (p.id === id ? to(p) : p)) } : m));
    setPast(apply);
    setMessages(apply);
  }

  /** Gives the cards named in `ids` that are still `from` another status. */
  function move(ids: string[], from: SolmsProposal['status'], to: SolmsProposal['status']) {
    ids.forEach((id) => change(id, (p) => (p.status === from ? { ...p, status: to } : p)));
  }

  /** King Sol says it from his box; any cards with it go straight into the chat. */
  function say(answer: SolmsAnswer, face = faceOf(answer)) {
    const id = `n${nextId.current++}`;
    setMessages((list) => [...list, { id, from: 'solms', text: answer.reply, proposals: answer.proposals }]);
    setSpoken(id);
    playSound('received');
    sol.speak(answer.reply, face);
  }

  async function confirm(id: string, said?: string) {
    const { reply, receipt_id } = await confirmProposal(id, said);
    if (reply) setTimeout(() => say({ reply }, 'happy'), AFTER_STAMP_MS);
    if (receipt_id) change(id, (p) => ({ ...p, receipt_id }));
    // A reply sent while this was saving may have greyed the card already.
    move([id], 'pending', 'confirmed');
    move([id], 'cancelled', 'confirmed');
  }

  async function swap(id: string) {
    const turned = await swapProposal(id);
    change(id, () => turned);
  }

  // The cards get functions that never change, which run the latest ones above.
  const cardActions = useRef({ confirm, swap });
  useLayoutEffect(() => {
    cardActions.current = { confirm, swap };
  });
  const onConfirm = useCallback((id: string) => cardActions.current.confirm(id), []);
  const onSwap = useCallback((id: string) => cardActions.current.swap(id), []);

  /** A typed yes or no on the one waiting card. */
  async function answerCard(id: string, text: string, yes: boolean) {
    setWaiting(true);
    try {
      if (yes) await confirm(id, text);
      else {
        const { reply } = await cancelProposal(id, text);
        move([id], 'pending', 'cancelled');
        say({ reply }, 'sad');
      }
    } catch (error) {
      say({ reply: error instanceof Error ? error.message : FAILED }, 'panic');
    }
    setWaiting(false);
  }

  /** Reads the next older page. True when it brought anything. */
  async function loadPast() {
    if (loading.current) return false;
    let found = false;
    loading.current = true;
    try {
      const page = await solmsHistory(oldest.current);
      more.current = page.more;
      found = page.messages.length > 0;
      if (found) {
        prepended.current = oldest.current !== undefined;
        oldest.current = page.messages[0].id;
        setPast((list) => [...page.messages.map(fromHistory), ...list]);
      }
    } catch {
      // The chat still works without its past; scrolling up again retries.
    }
    loading.current = false;
    return found;
  }

  useEffect(() => {
    // A first meeting gets an introduction.
    loadPast().then((found) => sol.greet(found ? WELCOME_BACK : GREETING));
    // Once, on opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A line leaving his box can land above a card: the thread is back at its end before that is painted, so the card
  // does not drop and come back.
  useLayoutEffect(() => thread.current?.scrollToEnd({ animated: false }), [spoken]);

  async function send() {
    const text = draft.trim();
    if (blocked) return;
    const sending = photo;
    playSound('send');
    const waitingCards = [...past, ...messages].flatMap((m) => m.proposals ?? []).filter((p) => p.status === 'pending').map((p) => p.id);
    setMessages((list) => [...list, { id: `n${nextId.current++}`, from: 'me', text, photo: sending ?? undefined }]);
    setDraft('');
    setPhoto(null);
    setWaiting(true);
    setSpoken(null);
    const typed = !sending && waitingCards.length === 1 && (YES.test(text) || NO.test(text));
    sol.think(sending ? 'search' : workingFace(text));
    // Keep the keyboard up for the next message: the web drops focus on Return and on the Send button.
    setTimeout(() => input.current?.focus(), 0);
    if (typed) return answerCard(waitingCards[0]!, text, YES.test(text));
    let answer: SolmsAnswer;
    let face: Mood | undefined;
    try {
      answer = sending ? await askSolms(text, await uploadSolmsPhoto(sending)) : await askSolms(text);
      // A question leaves the cards waiting; a new one, or dropping them, closes them.
      if (answer.closed) move(waitingCards, 'pending', answer.closed);
    } catch (error) {
      answer = { reply: error instanceof Error ? error.message : FAILED };
      face = 'panic';
    }
    say(answer, face);
    setWaiting(false);
  }

  // The chat box sits 46px above the bottom; with the keyboard up it keeps 8px from the keyboard.
  // Web: the footer holds the whole gap, safe area included, and slides it with the keyboard instead of jumping.
  const rest = Math.max(0, stickyBottom - insets.bottom);
  const paddingBottom = keyboard ? spacing.sm : web ? insets.bottom + rest : rest;
  const edges = keyboard || web ? (['top', 'left', 'right'] as const) : (['top', 'bottom', 'left', 'right'] as const);

  return (
    <SafeAreaView edges={edges} style={styles.safe}>
      <KeyboardAvoidingView style={[styles.flex, covered > 0 && { paddingBottom: covered }]} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
        <View style={styles.header}>
          <Pressable {...KEEP_FOCUS} accessibilityRole="button" accessibilityLabel="Back" onPress={goBack} hitSlop={8} style={styles.back}>
            <ChevronIcon color={palette.textHeading} direction="left" />
          </Pressable>
          <ThemedText variant="headline" accessibilityRole="header">
            Solms
          </ThemedText>
          <Pressable accessibilityRole="button" accessibilityLabel={muted ? 'Turn sound on' : 'Turn sound off'} onPress={toggleMute} hitSlop={8} style={styles.back}>
            <SoundIcon color={palette.textHeading} off={muted} />
          </Pressable>
        </View>

        <View style={styles.flex}>
          <ScrollView
            ref={thread}
            testID="thread"
            style={styles.flex}
            contentContainerStyle={[styles.thread, { paddingBottom: CLEAR }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={(e) => {
              const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
              view.current.offset = contentOffset.y;
              view.current.below = contentSize && layoutMeasurement ? Math.max(0, contentSize.height - layoutMeasurement.height - contentOffset.y) : 0;
              if (view.current.offset < NEAR_TOP && more.current) loadPast();
            }}
            // The field moving up (keyboard, or a taller message) takes room from the thread: the bubbles move up with
            // it, so what was just above the field stays there. The web does this in useStickToBottom.
            onLayout={web ? undefined : (e) => thread.current?.scrollTo({ y: view.current.height - e.nativeEvent.layout.height - view.current.below, animated: false })}
            onContentSizeChange={(_, height) => {
              if (prepended.current) {
                prepended.current = false;
                thread.current?.scrollTo({ y: view.current.offset + height - view.current.height, animated: false });
              } else {
                // The rise is the animation: scrolling there smoothly too would move it twice.
                thread.current?.scrollToEnd({ animated: false });
              }
              view.current.height = height;
            }}
          >
            <Animated.View ref={stack} onLayout={onStack} style={[styles.stack, rising]}>
              {[...past, ...messages].map((m) =>
                inChat(m) ? <Said key={m.id} message={m} inBox={m.id === spoken} accounts={accounts} onConfirm={onConfirm} onSwap={onSwap} /> : null,
              )}
            </Animated.View>
          </ScrollView>
        </View>

        <Dialogue sol={sol} />

        <View style={[styles.footer, web && FOOTER_SLIDE, { paddingBottom }]}>
          <View style={styles.composer}>
            {/* The chosen photo takes the button's own place, so nothing moves. Pressing it again takes it off. */}
            <Pressable accessibilityRole="button" accessibilityLabel={photo ? 'Remove photo' : 'Attach photo'} onPress={attach} style={styles.attach}>
              {photo ? <Image source={{ uri: photo }} style={styles.chosen} /> : <PlusIcon color={palette.brand} size={22} />}
              {photo ? <ThemedText style={styles.remove}>×</ThemedText> : null}
            </Pressable>
            <TextInput
              ref={input}
              accessibilityLabel="Message"
              placeholder="Message Solms"
              placeholderTextColor={palette.textPlaceholder}
              selectionColor={palette.primary}
              value={draft}
              maxLength={SOLMS_MESSAGE_MAX}
              onChangeText={(value) => {
                setDraft(value);
                sol.watch(value);
              }}
              onFocus={() => setFocused(true)}
              onBlur={() => {
                setFocused(false);
                sol.lookAway();
              }}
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
              {...KEEP_FOCUS}
              accessibilityRole="button"
              accessibilityLabel="Send"
              accessibilityState={{ disabled: blocked }}
              disabled={blocked}
              onPress={send}
              style={[styles.send, blocked && styles.sendOff]}
            >
              <SendIcon color={palette.onBrand} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

type SaidProps = {
  message: Message;
  /** Its words are in King Sol's box for now. */
  inBox: boolean;
  accounts: Account[] | null;
  onConfirm: (id: string) => Promise<void>;
  onSwap: (id: string) => Promise<void>;
};

/** One message and its cards. Drawn again only when it changes: typing and King Sol's line redraw the screen many times a second. */
const Said = memo(function Said({ message: m, inBox, accounts, onConfirm, onSwap }: SaidProps) {
  const words = inBox ? '' : m.text;
  return (
    <View style={styles.stack}>
      {words || m.photo ? (
        <View style={[styles.bubble, m.from === 'me' ? styles.mine : styles.theirs]}>
          {m.from === 'solms' ? <ThemedText style={styles.who}>King Sol</ThemedText> : null}
          {m.photo ? <Image accessibilityLabel="Photo you sent" source={{ uri: m.photo }} style={styles.sent} /> : null}
          {words ? (
            <ThemedText style={[styles.bubbleText, m.from === 'me' && styles.mineText]}>
              {m.from === 'me' ? words : <Emphasis of={parts(words)} style={styles.bubbleText} />}
            </ThemedText>
          ) : null}
        </View>
      ) : null}
      {m.proposals?.map((p) => <ProposalCard key={p.id} proposal={p} accounts={accounts} onConfirm={onConfirm} onSwap={onSwap} />)}
    </View>
  );
});

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.background },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  back: { ...roundButton },
  // A few messages sit at the bottom, by the field. Clipped, so a bubble on its way in adds nothing to scroll to.
  thread: { flexGrow: 1, justifyContent: 'flex-end', width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', paddingHorizontal: 12, paddingVertical: spacing.sm, overflow: 'hidden' },
  stack: { gap: 6 },
  bubble: { maxWidth: '86%', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 14, borderCurve: 'continuous' },
  bubbleText: { fontSize: CHAT_FONT, lineHeight: 18 },
  theirs: { alignSelf: 'flex-start', backgroundColor: palette.surfacePressed },
  mine: { alignSelf: 'flex-end', backgroundColor: palette.brand },
  mineText: { color: palette.onBrand },
  who: { fontFamily: fontFamily.bodySemiBold, fontSize: 10, lineHeight: 14, color: palette.textHint },
  footer: { alignItems: 'center', paddingHorizontal: spacing.md, paddingTop: spacing.sm, backgroundColor: palette.background },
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
    fontSize: CHAT_FONT,
    color: palette.textHeading,
    // Web: the border shows focus, not the browser's own ring.
    outlineStyle: 'solid',
    outlineWidth: 0,
  },
  inputFocused: { borderColor: palette.primary },
  attach: { width: controlHeight, height: controlHeight, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, borderWidth: 1, borderColor: palette.borderStrong, backgroundColor: palette.surface, overflow: 'hidden' },
  chosen: { position: 'absolute', width: '100%', height: '100%' },
  remove: { fontSize: 22, lineHeight: 24, color: palette.onBrand, textShadowColor: '#000', textShadowRadius: 4 },
  sent: { width: 160, height: 200, borderRadius: 8, marginVertical: 2 },
  send: { width: controlHeight, height: controlHeight, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: palette.brand },
  sendOff: { opacity: 0.4 },
});
