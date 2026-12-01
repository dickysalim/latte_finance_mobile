import { Tabs, type Href } from 'expo-router';

import { FloatingTabBar } from '@/components/floating-tab-bar';
import { pageTransitionsOn } from '@/lib/pageTransitions';
import { tabSlide, tabSpec } from '@/lib/transitions';
import { palette } from '@/theme';
import { useRouter } from '@/lib/useRouter';

/** The signed-in app. The order here is the order of the bar: Home, Transactions, Solms (centre), Accounts, Config. */
export default function TabsLayout() {
  const router = useRouter();

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: palette.appBackground },
        ...(pageTransitionsOn ? null : { animation: 'shift', transitionSpec: tabSpec, sceneStyleInterpolator: tabSlide }),
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="transactions" options={{ title: 'Transactions' }} />
      {/* Solms is not a tab page: pressing it opens the chat over the whole screen, without the bar. */}
      <Tabs.Screen
        name="solms"
        options={{ title: 'Solms' }}
        listeners={{
          tabPress: (event) => {
            event.preventDefault();
            router.push('/solms-chat' as Href);
          },
        }}
      />
      <Tabs.Screen name="accounts" options={{ title: 'Accounts' }} />
      <Tabs.Screen name="config" options={{ title: 'Config' }} />
    </Tabs>
  );
}
