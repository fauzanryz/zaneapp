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
      className={`h-7 w-12 items-center justify-center rounded-full ${
        focused ? 'bg-secondary' : ''
      }`}>
      <SymbolView name={name} size={size} tintColor={color} />
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarShowLabel: true,
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: -1,
        },
        tabBarItemStyle: {
          paddingVertical: 4,
        },
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          elevation: 0,
          height: 66,
          paddingHorizontal: 6,
          paddingTop: 6,
          paddingBottom: 8,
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
              name={{
                ios: focused ? 'house.fill' : 'house',
                android: focused ? 'home' : 'home',
                web: focused ? 'home' : 'home',
              }}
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
                ios: focused ? 'creditcard.fill' : 'creditcard',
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
                ios: focused ? 'bubble.left.and.bubble.right.fill' : 'bubble.left.and.bubble.right',
                android: focused ? 'chat_bubble' : 'chat_bubble_outline',
                web: focused ? 'chat_bubble' : 'chat_bubble_outline',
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
              name={{
                ios: focused ? 'person.crop.circle.fill' : 'person.crop.circle',
                android: 'person',
                web: 'person',
              }}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen name="prayer" options={{ href: null, title: 'Ibadah' }} />
    </Tabs>
  );
}
