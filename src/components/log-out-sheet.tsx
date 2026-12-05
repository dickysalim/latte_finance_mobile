import { useAuth } from '@/auth/provider';
import { ConfirmSheet } from './confirm-sheet';

/** Asks before signing out: nothing happens until "Log out". */
export function LogOutSheet({ onClose }: { onClose: () => void }) {
  const { signOut } = useAuth();
  return <ConfirmSheet title="Log out?" message="You will need to sign in again on this device." confirm="Log out" fallback="Could not log out. Please try again." onConfirm={signOut} onClose={onClose} />;
}
