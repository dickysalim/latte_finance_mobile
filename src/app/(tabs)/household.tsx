import { useAuth } from '@/auth/provider';
import { AppScreen } from '@/components/app-screen';
import { MenuList } from '@/components/menu-list';
import { PanelHeader } from '@/components/panel-header';
import { householdLabel } from '@/lib/displayName';
import { HOUSEHOLD_MENU } from '@/lib/householdMenu';

/** Household: titled with the household's name, then the menu of what the household manages. */
export default function HouseholdScreen() {
  const { me } = useAuth();
  const title = me?.household_name || householdLabel(me?.household_owner_name) || 'Household';

  return (
    <AppScreen>
      <PanelHeader title={title} />
      <MenuList items={HOUSEHOLD_MENU} />
    </AppScreen>
  );
}
