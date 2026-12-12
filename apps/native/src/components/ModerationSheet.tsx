import { useMutation } from 'convex/react';
import { useState } from 'react';
import { Modal, Pressable, Text } from 'react-native';

import { api } from '@repo/backend/convex/_generated/api';
import type { Id } from '@repo/backend/convex/_generated/dataModel';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { useToast } from '@/components/ui/Toast';
import { useI18n } from '@/lib/i18n';
import { colors, fonts, radii } from '@/theme/tokens';

// Report & block flow (App Store Guideline 1.2) for a comment or a profile.
// A Modal instead of Alert.alert, because Alert buttons do nothing on web.
export type ModerationTarget = {
  name: string;
  profileId: Id<'playerProfiles'> | null; // comment authors without a profile can't be blocked
  commentId?: Id<'comments'>;
};
export type ModerationStep = 'menu' | 'reason' | 'block';

const REASONS = ['spam', 'abuse', 'inappropriate'] as const;

type Props = { target: ModerationTarget | null; step: ModerationStep; onClose: () => void };

export function ModerationSheet({ target, step, onClose }: Props) {
  return (
    <Modal visible={!!target} transparent animationType="fade" onRequestClose={onClose}>
      {/* Body unmounts on close, so the next open starts fresh at `step`. */}
      {target ? <Body target={target} step={step} onClose={onClose} /> : null}
    </Modal>
  );
}

function Body({ target, step: initialStep, onClose }: Props & { target: ModerationTarget }) {
  const { t } = useI18n();
  const toast = useToast();
  const reportComment = useMutation(api.moderation.reportComment);
  const reportProfile = useMutation(api.moderation.reportProfile);
  const block = useMutation(api.moderation.block);
  const [step, setStep] = useState(initialStep);
  const [busy, setBusy] = useState(false);

  const report = async (reason: (typeof REASONS)[number]) => {
    setBusy(true);
    try {
      if (target.commentId) await reportComment({ commentId: target.commentId, reason });
      else if (target.profileId) await reportProfile({ profileId: target.profileId, reason });
      toast.show(t('moderation.reported'), 'success');
      onClose();
    } catch {
      toast.show(t('moderation.reportFailed'));
    } finally {
      setBusy(false);
    }
  };

  const confirmBlock = async () => {
    if (!target.profileId) return;
    setBusy(true);
    try {
      await block({ profileId: target.profileId });
      toast.show(t('moderation.blocked', { name: target.name }), 'success');
      onClose();
    } catch {
      toast.show(t('moderation.blockFailed'));
    } finally {
      setBusy(false);
    }
  };

  const title =
    step === 'menu'
      ? t('moderation.commentTitle', { name: target.name })
      : step === 'reason'
        ? t('moderation.reportTitle')
        : t('moderation.blockTitle', { name: target.name });

  return (
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Pressable style={{ width: '100%', maxWidth: 360, backgroundColor: colors.white, borderRadius: radii.lg, padding: 22 }}>
          <Text style={{ fontFamily: fonts.sansBold, fontSize: 16, color: colors.ink, marginBottom: 12 }}>{title}</Text>

          {step === 'menu' ? (
            <>
              <Row label={t('moderation.report')} onPress={() => setStep('reason')} />
              {target.profileId ? <Row label={t('moderation.block', { name: target.name })} danger onPress={() => setStep('block')} /> : null}
            </>
          ) : null}

          {step === 'reason' ? REASONS.map((r) => <Row key={r} label={t(`moderation.reason.${r}`)} onPress={busy ? undefined : () => report(r)} />) : null}

          {step === 'block' ? (
            <>
              <Text style={{ fontFamily: fonts.sans, fontSize: 14, color: colors.inkSecondary, lineHeight: 21, marginBottom: 18 }}>{t('moderation.blockBody')}</Text>
              <PrimaryButton label={t('moderation.blockConfirm')} loading={busy} style={{ backgroundColor: colors.redDark }} onPress={confirmBlock} />
            </>
          ) : null}

          <Pressable onPress={onClose} disabled={busy} style={{ alignItems: 'center', paddingTop: 14 }}>
            <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 14, color: colors.inkSecondary }}>{t('common.cancel')}</Text>
          </Pressable>
        </Pressable>
      </Pressable>
  );
}

function Row({ label, onPress, danger }: { label: string; onPress?: () => void; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={{ paddingVertical: 13, borderTopWidth: 1, borderTopColor: colors.border }}>
      <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 14, color: danger ? colors.redDark : colors.ink }}>{label}</Text>
    </Pressable>
  );
}
