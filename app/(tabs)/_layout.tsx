import { SymbolView } from 'expo-symbols';
import { Tabs } from 'expo-router/js-tabs';
import { StyleSheet, View } from 'react-native';

import { CreateFabSlot } from '@/features/create/components/create-fab-slot';
import { GooeyCreateMenu } from '@/features/create/components/gooey-create-menu';
import { MenuDismissArea } from '@/features/create/components/menu-dismiss-area';
import { colors } from '@/theme/tokens';

export default function TabsLayout() {
  return (
    <View style={styles.root}>
      <MenuDismissArea>
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: colors.tabActive,
            tabBarInactiveTintColor: colors.tabInactive,
          }}
        >
          <Tabs.Screen
            name="index"
            options={{
              title: 'Карта',
              tabBarIcon: ({ color, size }) => (
                <SymbolView name="map" tintColor={color} size={size} />
              ),
            }}
          />
          <Tabs.Screen
            name="feed"
            options={{
              title: 'Лента',
              tabBarIcon: ({ color, size }) => (
                <SymbolView name="magnifyingglass" tintColor={color} size={size} />
              ),
            }}
          />
          <Tabs.Screen
            name="create"
            options={{
              title: 'Создать',
              tabBarButton: () => <CreateFabSlot />,
            }}
          />
          <Tabs.Screen
            name="messages"
            options={{
              title: 'Директ',
              tabBarIcon: ({ color, size }) => (
                <SymbolView name="bubble.left.and.bubble.right" tintColor={color} size={size} />
              ),
            }}
          />
          <Tabs.Screen
            name="profile"
            options={{
              title: 'Профиль',
              tabBarIcon: ({ color, size }) => (
                <SymbolView name="person.crop.circle" tintColor={color} size={size} />
              ),
            }}
          />
        </Tabs>
      </MenuDismissArea>
      <GooeyCreateMenu />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
