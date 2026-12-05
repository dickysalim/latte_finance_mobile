import { useFonts } from 'expo-font';
import { useSegments, type Href } from 'expo-router';
import { Stack } from 'expo-router/js-stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { readHome } from '@/api';
import { AuthProvider, useAuth, type AuthStatus } from '@/auth/provider';
import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { installPageTransitions, pageTransitionsOn } from '@/lib/pageTransitions';
import { installPhoneKeyboard } from '@/lib/phoneKeyboard';
import { readSolms } from '@/lib/solmsRecent';
import { pageSpec } from '@/lib/transitions';
import { fontAssets, palette } from '@/theme';
import { useRouter } from '@/lib/useRouter';

void SplashScreen.preventAutoHideAsync();
// Before any navigation happens.
installPageTransitions();
// Before any field appears.
installPhoneKeyboard();
// Before Home's pieces ask one by one: they wait for this one answer instead. It waits for the stored session itself.
readHome();
// The chat opens with its last messages already there. Signed out or offline, it reads them when opened.
readSolms().catch(() => {});

/** Pages anyone may open, signed in or not: the emailed links. */
const PUBLIC_ROUTES = new Set(['verify', 'invite']);
const GUEST_ROUTES = new Set(['login', 'signup', 'check-email']);

function targetFor(status: AuthStatus): { home: Href; allowed: Set<string> } | null {
  switch (status) {
    case 'signedOut':
      return { home: '/login' as Href, allowed: new Set([...GUEST_ROUTES, ...PUBLIC_ROUTES]) };
    case 'profile':
      return { home: '/complete-profile' as Href, allowed: new Set(['complete-profile', ...PUBLIC_ROUTES]) };
    case 'ready':
      return { home: '/' as Href, allowed: new Set(['(tabs)', 'account-new', 'account-edit', 'account-adjust', 'transaction-new', 'transaction-detail', 'transaction-filters', 'transactions', 'manage', 'solms-chat', ...PUBLIC_ROUTES]) };
    default:
      return null;
  }
}

/** Sends the user to the screen their auth state needs. */
function useAuthRedirect() {
  const { status } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const first = (segments[0] as string | undefined) ?? '';

  useEffect(() => {
    const target = targetFor(status);
    if (!target) return;
    if (!target.allowed.has(first)) router.replace(target.home);
  }, [status, first, router]);
}

function Gate() {
  const { status, retry } = useAuth();
  useAuthRedirect();

  useEffect(() => {
    if (status !== 'loading') void SplashScreen.hideAsync();
  }, [status]);

  if (status === 'offline') {
    return (
      <Screen>
        <ThemedText variant="title">Cannot reach the server</ThemedText>
        <ThemedText>You are still logged in. Check your connection, then try again.</ThemedText>
        <Button title="Try again" onPress={() => void retry()} />
      </Screen>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          // A new screen slides in from the right; going back slides it out to the right, on every platform including web.
          // Web with View Transitions: the browser slides pages (lib/pageTransitions), so the stack does not.
          animation: pageTransitionsOn ? 'none' : 'slide_from_right',
          transitionSpec: pageSpec,
          // The page only slides: nothing dims behind it.
          cardOverlayEnabled: false,
          // flex and minHeight keep each page exactly one screen tall. On mobile web the stack otherwise lets a long
          // page grow past the screen, so its own scroll view never scrolls and the keyboard covers fields.
          cardStyle: { backgroundColor: palette.background, flex: 1, minHeight: 0 },
        }}
      />
    </>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts(fontAssets);
  // A font that fails to load must not block the app: fall back to system fonts.
  if (!loaded && !error) return null;
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  );
}
