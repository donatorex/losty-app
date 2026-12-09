import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TelegramIcon, WhatsAppIcon } from '@/components/icons/brand-icons';
import type { PostAuthor, PostContacts } from '@/features/posts/post-detail';
import { colors, palette, radii, typography } from '@/theme/tokens';

export const AUTHOR_ACTIONS_BAR_HEIGHT = 108;

type AuthorActionsBarProps = {
  author: PostAuthor;
  contacts: PostContacts;
  onAuthorPress: () => void;
  onWrite: () => void;
};

type ContactLinkProps = {
  label: string;
  url: string;
  children: ReactNode;
};

function ContactLink({ label, url, children }: ContactLinkProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="link"
      onPress={() => {
        void Linking.openURL(url).catch(() => undefined);
      }}
      style={({ pressed }) => [styles.contact, pressed && styles.contactPressed]}
    >
      {children}
    </Pressable>
  );
}

export function AuthorActionsBar({
  author,
  contacts,
  onAuthorPress,
  onWrite,
}: AuthorActionsBarProps) {
  const insets = useSafeAreaInsets();
  const phoneDigits = contacts.phone?.replace(/[^\d+]/g, '');

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <Pressable
        accessibilityLabel={`Открыть профиль автора: ${author.name}`}
        accessibilityRole="button"
        hitSlop={{ top: 3, bottom: 4 }}
        onPress={onAuthorPress}
        style={({ pressed }) => [styles.author, pressed && styles.authorPressed]}
      >
        {author.avatar ? (
          <Image accessible={false} source={author.avatar} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarFallback]}>
            <Text maxFontSizeMultiplier={1.2} style={styles.initials}>
              {author.initials}
            </Text>
          </View>
        )}
        <Text maxFontSizeMultiplier={1.4} numberOfLines={1} style={styles.name}>
          {author.name}
        </Text>
        <SymbolView
          accessible={false}
          name="chevron.right"
          size={15}
          tintColor={palette.ink['400']}
          weight="semibold"
        />
      </Pressable>

      <View style={styles.actions}>
        <Pressable
          accessibilityLabel="Написать автору"
          accessibilityRole="button"
          onPress={onWrite}
          style={({ pressed }) => [styles.primary, pressed && styles.primaryPressed]}
        >
          <SymbolView name="bubble.left" size={19} tintColor={colors.text} weight="semibold" />
          <Text maxFontSizeMultiplier={1.3} style={styles.primaryText}>
            Написать
          </Text>
        </Pressable>

        {phoneDigits ? (
          <ContactLink label="Позвонить" url={`tel:${phoneDigits}`}>
            <SymbolView name="phone" size={20} tintColor={colors.text} weight="semibold" />
          </ContactLink>
        ) : null}

        {contacts.whatsapp ? (
          <ContactLink label="Написать в WhatsApp" url={`https://wa.me/${contacts.whatsapp}`}>
            <WhatsAppIcon />
          </ContactLink>
        ) : null}

        {contacts.telegram ? (
          <ContactLink label="Написать в Telegram" url={`https://t.me/${contacts.telegram}`}>
            <TelegramIcon />
          </ContactLink>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 30,
    paddingTop: 10,
    paddingHorizontal: 15,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: palette.paper.line,
    shadowColor: '#201a10',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 20,
  },
  author: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 38,
  },
  authorPressed: {
    opacity: 0.6,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: radii.pill,
    backgroundColor: palette.paper['100'],
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    ...typography.footnote,
    color: colors.textMuted,
    fontWeight: '700',
  },
  name: {
    ...typography.subhead,
    flex: 1,
    flexShrink: 1,
    color: colors.text,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: 7,
    marginTop: 10,
  },
  primary: {
    flex: 1,
    height: 50,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    backgroundColor: colors.brand,
  },
  primaryPressed: {
    backgroundColor: colors.brandPressed,
  },
  primaryText: {
    ...typography.callout,
    color: colors.text,
    fontWeight: '700',
  },
  contact: {
    width: 50,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: palette.paper.line,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
  },
  contactPressed: {
    backgroundColor: palette.paper['50'],
  },
});
