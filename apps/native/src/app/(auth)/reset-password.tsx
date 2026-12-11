import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { authClient } from '@/lib/auth-client';
import { Header } from '@/components/ui/Header';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { SectionLabel } from '@/components/ui/SectionLabel';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { friendlyErrorMessage } from '@/lib/errorMessages';
import { useT } from '@/lib/i18n';
import { colors, fonts } from '@/theme/tokens';

// Target of the reset mail link. Better Auth appends ?token=... on success or
// ?error=INVALID_TOKEN when the link is expired/used.
export default function ResetPassword() {
  const router = useRouter();
  const toast = useToast();
  const t = useT();
  const { token, error } = useLocalSearchParams<{ token?: string; error?: string }>();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const invalidLink = !token || !!error;

  const submit = async () => {
    if (!token) return;
    setBusy(true);
    try {
      const { error: err } = await authClient.resetPassword({ newPassword: password, token });
      if (err) {
        toast.show(friendlyErrorMessage(err, t('auth.reset.failed'), t));
        return;
      }
      toast.show(t('auth.reset.done'), 'success');
      router.replace('/(auth)/login');
    } catch (e) {
      toast.show(friendlyErrorMessage(e, t('auth.reset.failed'), t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.screen }}>
      <Header title={t('auth.reset.title')} onBack={() => router.replace('/(auth)/welcome')} />
      <View style={{ flex: 1, padding: 24 }}>
        <Text style={{ fontFamily: fonts.sans, fontSize: 14, color: colors.inkSecondary, marginBottom: 24, lineHeight: 21 }}>
          {invalidLink ? t('auth.reset.invalid') : t('auth.reset.subtitle')}
        </Text>
        {invalidLink ? (
          <PrimaryButton label={t('auth.forgot.title')} onPress={() => router.replace('/(auth)/forgot-password')} />
        ) : (
          <>
            <SectionLabel>{t('settings.password.new')}</SectionLabel>
            <TextField icon="lock" secure value={password} onChangeText={setPassword} placeholder="••••••••" editable={!busy} />
            <View style={{ flex: 1 }} />
            <PrimaryButton label={t('auth.reset.submit')} onPress={submit} disabled={password.length < 8} loading={busy} />
          </>
        )}
      </View>
    </View>
  );
}
