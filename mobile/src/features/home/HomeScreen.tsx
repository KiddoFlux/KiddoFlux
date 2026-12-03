import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  TAB_BAR_BOTTOM_GAP,
  TAB_BAR_HEIGHT,
} from '@/components/navigation/TabBar';

import type { ZiSaptamana } from '@/types/profil';

import { HomeHeader } from './components/HomeHeader';
import { NextRideCard } from './components/NextRideCard';
import { PlanRidesCard } from './components/PlanRidesCard';
import { QuickActionsMenu } from './components/QuickActionsMenu';
import type { CurrentUser, NextRide } from './types';

const SCREEN_TOP_PADDING = 26;
const SCREEN_SIDE_PADDING = 20;
const SECTION_GAP = 18;

export type HomeScreenProps = {
  user: CurrentUser;
  nextRide: NextRide;
  hasUnreadNotifications: boolean;
  activeDays?: readonly ZiSaptamana[];
  onOpenProfile: () => void;
  onOpenNotifications: () => void;
  onOpenNextRide: () => void;
  onOpenSchedule: () => void;
  onOpenMap: () => void;
  onValidateArrival: () => void;
  onReportAlert: () => void;
  onPlanRides: () => void;
};

export function HomeScreen({
  user,
  nextRide,
  hasUnreadNotifications,
  activeDays,
  onOpenProfile,
  onOpenNotifications,
  onOpenNextRide,
  onOpenSchedule,
  onOpenMap,
  onValidateArrival,
  onReportAlert,
  onPlanRides,
}: HomeScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-mint"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          gap: SECTION_GAP,
          paddingHorizontal: SCREEN_SIDE_PADDING,
          paddingTop: insets.top + SCREEN_TOP_PADDING,
          paddingBottom:
            insets.bottom + TAB_BAR_BOTTOM_GAP + TAB_BAR_HEIGHT + SECTION_GAP,
        }}
      >
        <HomeHeader
          user={user}
          hasUnreadNotifications={hasUnreadNotifications}
          onOpenProfile={onOpenProfile}
          onOpenNotifications={onOpenNotifications}
        />
        <NextRideCard ride={nextRide} onPress={onOpenNextRide} />
        <QuickActionsMenu
          onOpenSchedule={onOpenSchedule}
          onOpenMap={onOpenMap}
          onValidateArrival={onValidateArrival}
          onReportAlert={onReportAlert}
        />
        <PlanRidesCard activeDays={activeDays} onPress={onPlanRides} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
