import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';

import { colors, fonts, radii } from '@/theme/tokens';

// Icon + input row, same look as the login form. `secure` adds the eye toggle.
export function TextField({ icon, secure, invalid, ...input }: TextInputProps & { icon: React.ComponentProps<typeof Feather>['name']; secure?: boolean; invalid?: boolean }) {
  const [hidden, setHidden] = useState(true);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.white, borderWidth: 1.5, borderColor: invalid ? colors.red : colors.border, borderRadius: radii.md, paddingHorizontal: 14, paddingVertical: 14 }}>
      <Feather name={icon} size={17} color={colors.inkMuted} />
      <TextInput
        autoCapitalize="none"
        autoCorrect={false}
        placeholderTextColor={colors.inkMuted}
        secureTextEntry={secure && hidden}
        {...input}
        style={{ flex: 1, fontFamily: fonts.sans, fontSize: 15, color: colors.ink, padding: 0 }}
      />
      {secure ? (
        <Pressable onPress={() => setHidden((h) => !h)} hitSlop={8}>
          <Feather name={hidden ? 'eye' : 'eye-off'} size={18} color={colors.inkMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}
