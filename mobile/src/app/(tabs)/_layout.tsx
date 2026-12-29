import { Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { View, type ColorValue } from 'react-native';

import { appColors } from '@/lib/app-theme';

const colors = appColors.light;

type TabIconProps = {
  focused: boolean;
  color: ColorValue;
  size: number;
  name: React.ComponentProps<typeof SymbolView>['name'];
};

function TabIcon({ focused, color, name, size }: TabIconProps) {
  return (
    <View
      className={`h-8 w-12 items-center justify-center rounded-full ${
        focused ? 'bg-brand' : ''
      }`}>
      <SymbolView
        name={name}
        size={size}
        tintColor={focused ? colors.brandForeground : color}
      />
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarShowLabel: true,
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
          marginTop: 2,
        },
        tabBarItemStyle: {
          paddingVertical: 4,
        },
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          elevation: 0,
          height: 64,
          paddingHorizontal: 6,
          paddingTop: 6,
          paddingBottom: 6,
          shadowOpacity: 0,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Beranda',
          tabBarAccessibilityLabel: 'Beranda',
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon
              color={color}
              focused={focused}
              name={{ ios: 'house', android: 'home', web: 'home' }}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="finance"
        options={{
          title: 'Keuangan',
          tabBarAccessibilityLabel: 'Keuangan',
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon
              color={color}
              focused={focused}
              name={{
                ios: 'creditcard',
                android: 'account_balance_wallet',
                web: 'account_balance_wallet',
              }}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="assistant"
        options={{
          title: 'Asisten',
          tabBarAccessibilityLabel: 'Asisten AI',
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon
              color={color}
              focused={focused}
              name={{
                ios: 'bubble.left.and.bubble.right',
                android: 'chat_bubble',
                web: 'chat_bubble',
              }}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="planner"
        options={{
          title: 'Planner',
          tabBarAccessibilityLabel: 'Planner',
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon
              color={color}
              focused={focused}
              name={{ ios: 'checklist', android: 'checklist', web: 'checklist' }}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarAccessibilityLabel: 'Profil',
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon
              color={color}
              focused={focused}
              name={{ ios: 'person', android: 'person', web: 'person' }}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen name="prayer" options={{ href: null, title: 'Ibadah' }} />
    </Tabs>
  );
}
