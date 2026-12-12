import { useEffect } from 'react';
import { AppState } from 'react-native';
import { Tabs } from 'expo-router/js-tabs';
import { useMutation } from 'convex/react';
import { api } from '@repo/backend/convex/_generated/api';
import { TabBar } from '@/components/ui/TabBar';
import { usePushNotifications } from '@/lib/usePushNotifications';

export default function TabsLayout() {
  // Mark the user active when the signed-in app opens or returns to the
  // foreground (reaching tabs means authenticated + profile exists). Feeds DAU.
  const touchActive = useMutation(api.users.touchActive);
  useEffect(() => {
    touchActive().catch(() => {});
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') touchActive().catch(() => {});
    });
    return () => sub.remove();
  }, [touchActive]);
  usePushNotifications();

  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="freunde" />
      <Tabs.Screen name="rangliste" />
      <Tabs.Screen name="profil" />
    </Tabs>
  );
}
