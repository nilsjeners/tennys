import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { authClient } from '@/lib/auth-client';
import { Header } from '@/components/ui/Header';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { SectionLabel } from '@/components/ui/SectionLabel';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { friendlyErrorMessage } from '@/lib/errorMessages';
import { isValidEmail } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { colors, fonts } from '@/theme/tokens';

// Request a reset link. The mail link lands on reset-password.tsx via
// tennys://reset-password?token=... (or the web origin in the browser build).
export default function ForgotPassword() {
  const router = useRouter();
  const toast = useToast();
  const t = useT();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const valid = isValidEmail(email);

  const submit = async () => {
    setBusy(true);
    try {
      const { error } = await authClient.requestPasswordReset({ email: email.trim(), redirectTo: Linking.createURL('/reset-password') });
      if (error) toast.show(friendlyErrorMessage(error, t('auth.forgot.failed'), t));
      else setSent(true);
    } catch (e) {
      toast.show(friendlyErrorMessage(e, t('auth.forgot.failed'), t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.screen }}>
      <Header title={t('auth.forgot.title')} onBack={() => router.back()} />
      <View style={{ flex: 1, padding: 24 }}>
        <Text style={{ fontFamily: fonts.sans, fontSize: 14, color: colors.inkSecondary, marginBottom: 24, lineHeight: 21 }}>
          {sent ? t('auth.forgot.sent') : t('auth.forgot.subtitle')}
        </Text>
        {sent ? null : (
          <>
            <SectionLabel>{t('auth.login.email')}</SectionLabel>
            <TextField icon="mail" value={email} onChangeText={setEmail} placeholder="anna.berg@mail.de" keyboardType="email-address" editable={!busy} invalid={email.trim().length > 0 && !valid} />
            <View style={{ flex: 1 }} />
            <PrimaryButton label={t('auth.forgot.submit')} onPress={submit} disabled={!valid} loading={busy} />
          </>
        )}
      </View>
    </View>
  );
}
