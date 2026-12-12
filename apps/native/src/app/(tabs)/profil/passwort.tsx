import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { authClient } from '@/lib/auth-client';
import { Header } from '@/components/ui/Header';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { SectionLabel } from '@/components/ui/SectionLabel';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { friendlyErrorMessage } from '@/lib/errorMessages';
import { useT } from '@/lib/i18n';
import { colors } from '@/theme/tokens';

// Change password (accounts with an email/password login only; the settings
// row is hidden for Apple/Google-only accounts). Signs out other devices.
export default function Passwort() {
  const router = useRouter();
  const toast = useToast();
  const t = useT();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      const { error } = await authClient.changePassword({ currentPassword: current, newPassword: next, revokeOtherSessions: true });
      if (error) {
        toast.show(friendlyErrorMessage(error, t('settings.password.failed'), t));
        return;
      }
      toast.show(t('settings.password.done'), 'success');
      router.back();
    } catch (e) {
      toast.show(friendlyErrorMessage(e, t('settings.password.failed'), t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.screen }}>
      <Header title={t('settings.changePassword')} onBack={() => router.back()} />
      <View style={{ flex: 1, padding: 24 }}>
        <SectionLabel>{t('settings.password.current')}</SectionLabel>
        <TextField icon="lock" secure value={current} onChangeText={setCurrent} placeholder="••••••••" editable={!busy} />
        <View style={{ height: 18 }} />
        <SectionLabel>{t('settings.password.new')}</SectionLabel>
        <TextField icon="lock" secure value={next} onChangeText={setNext} placeholder="••••••••" editable={!busy} />
        <View style={{ flex: 1 }} />
        <PrimaryButton label={t('settings.password.save')} onPress={submit} disabled={!current || next.length < 8} loading={busy} />
      </View>
    </View>
  );
}
