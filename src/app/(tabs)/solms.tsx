import { Redirect, type Href } from 'expo-router';

/** Holds the centre place in the bar. Pressing it opens the chat; opening its address does the same. */
export default function SolmsScreen() {
  return <Redirect href={'/solms-chat' as Href} />;
}
