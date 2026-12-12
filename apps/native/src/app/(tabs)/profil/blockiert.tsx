import { useRouter } from 'expo-router';
import { useMutation, useQuery } from 'convex/react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { api } from '@repo/backend/convex/_generated/api';
import type { Id } from '@repo/backend/convex/_generated/dataModel';
import { Avatar } from '@/components/ui/Avatar';
import { Header } from '@/components/ui/Header';
import { useToast } from '@/components/ui/Toast';
import { useT } from '@/lib/i18n';
import { colors, fonts, radii } from '@/theme/tokens';

// Settings → blocked users. Unblocking here is the same as on the profile.
export default function Blockiert() {
  const router = useRouter();
  const toast = useToast();
  const t = useT();
  const blocked = useQuery(api.moderation.listBlocked);
  const unblock = useMutation(api.moderation.unblock);

  const onUnblock = async (profileId: Id<'playerProfiles'>) => {
    try {
      await unblock({ profileId });
      toast.show(t('moderation.unblocked'), 'success');
    } catch {
      toast.show(t('moderation.blockFailed'));
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.screen }}>
      <Header title={t('moderation.blockedList')} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {blocked?.length === 0 ? (
          <Text style={{ fontFamily: fonts.sans, fontSize: 14, color: colors.inkSecondary, textAlign: 'center', marginTop: 24 }}>{t('moderation.blockedEmpty')}</Text>
        ) : (
          <View style={{ backgroundColor: colors.white, borderRadius: radii.lg, overflow: 'hidden' }}>
            {blocked?.map((b, i) => (
              <View
                key={b.profileId}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}
              >
                <Avatar initials={b.name.slice(0, 2).toUpperCase()} uri={b.avatarUrl} size={36} />
                <Text style={{ flex: 1, fontFamily: fonts.sansSemiBold, fontSize: 15, color: colors.ink }} numberOfLines={1}>
                  {b.name}
                </Text>
                <Pressable onPress={() => onUnblock(b.profileId)} hitSlop={8}>
                  <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 14, color: colors.blue }}>{t('moderation.unblock')}</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
