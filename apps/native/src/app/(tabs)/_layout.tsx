import { useEffect } from 'react';
import { AppState } from 'react-native';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useConvexAuth, useMutation } from 'convex/react';
import { api } from '@repo/backend/convex/_generated/api';
import { TabBar } from '@/components/ui/TabBar';
import { usePushNotifications } from '@/lib/usePushNotifications';

// Signed-out deep links or web URLs like /profil go to the welcome screen.
export default function TabsLayout() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  if (isLoading) return null;
  if (!isAuthenticated) return <Redirect href="/(auth)/welcome" />;
  return <SignedInTabs />;
}

function SignedInTabs() {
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
