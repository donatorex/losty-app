import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { pluralizePosts } from '@/features/posts/filters';
import { formatMemberSince } from '@/features/profile/profile-data';
import type { ProfileData } from '@/features/profile/profile-data';
import { colors, palette, radii, shadows, typography } from '@/theme/tokens';

type ProfileHeaderProps = {
  profile: ProfileData;
  postCount: number;
  isOwner: boolean;
  onOpenSettings?: () => void;
  onBack?: () => void;
};

export function ProfileHeader({
  profile,
  postCount,
  isOwner,
  onOpenSettings,
  onBack,
}: ProfileHeaderProps) {
  const insets = useSafeAreaInsets();
  const since = formatMemberSince(profile.memberSince);
  const count = pluralizePosts(postCount);

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      {isOwner ? (
        onOpenSettings ? (
          <Pressable
            accessibilityLabel="Настройки"
            accessibilityRole="button"
            hitSlop={8}
            onPress={onOpenSettings}
            style={({ pressed }) => [
              styles.iconButton,
              styles.settings,
              { top: insets.top + 10 },
              pressed && styles.pressed,
            ]}
          >
            <SymbolView
              accessible={false}
              name="gearshape"
              size={19}
              tintColor={colors.text}
              weight="semibold"
            />
          </Pressable>
        ) : null
      ) : (
        <View style={styles.topRow}>
          <Pressable
            accessibilityLabel="Назад"
            accessibilityRole="button"
            hitSlop={8}
            onPress={onBack}
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          >
            <SymbolView
              accessible={false}
              name="chevron.left"
              size={18}
              tintColor={colors.text}
              weight="semibold"
            />
          </Pressable>
          <View style={styles.spacer} />
          <Text style={styles.eyebrow}>Автор</Text>
        </View>
      )}

      <View accessible={false} style={styles.avatar}>
        <Text maxFontSizeMultiplier={1.1} style={styles.initials}>
          {profile.initials}
        </Text>
      </View>

      <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.name}>
        {profile.name}
      </Text>

      {profile.bio ? (
        <Text maxFontSizeMultiplier={1.4} style={styles.bio}>
          {profile.bio}
        </Text>
      ) : null}

      <Text maxFontSizeMultiplier={1.4} style={styles.meta}>
        {since ? `На Losty с ${since}` : ''}
        {since ? <Text style={styles.metaDot}> · </Text> : null}
        <Text style={styles.metaCount}>{count}</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'relative',
    paddingHorizontal: 20,
    paddingBottom: 4,
  },
  topRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  spacer: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: palette.ink['400'],
  },
  settings: {
    position: 'absolute',
    right: 20,
    zIndex: 2,
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    ...shadows['1'],
  },
  pressed: {
    opacity: 0.6,
  },
  avatar: {
    width: 84,
    height: 84,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
    borderRadius: radii.pill,
    backgroundColor: colors.text,
  },
  initials: {
    ...typography.title1,
    color: colors.surface,
    fontWeight: '800',
  },
  name: {
    maxWidth: 330,
    fontSize: 29,
    lineHeight: 32,
    fontWeight: '800',
    letterSpacing: -1,
    color: colors.text,
  },
  bio: {
    maxWidth: 320,
    marginTop: 9,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
  meta: {
    marginTop: 13,
    fontSize: 12,
    lineHeight: 16,
    color: palette.ink['400'],
    fontVariant: ['tabular-nums'],
  },
  metaDot: {
    color: palette.ink['400'],
  },
  metaCount: {
    color: palette.ink['600'],
    fontWeight: '600',
  },
});
