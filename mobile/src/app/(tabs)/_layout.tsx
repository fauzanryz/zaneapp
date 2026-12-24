import { Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';

import { appColors } from '@/lib/app-theme';
import { useAppColorScheme } from '@/lib/theme';

export default function TabsLayout() {
  const mode = useAppColorScheme();
  const colors = appColors[mode];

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
          fontWeight: '500',
          marginTop: 2,
        },
        tabBarItemStyle: {
          paddingVertical: 4,
        },
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          elevation: 0,
          height: 64,
          paddingHorizontal: 8,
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
            <SymbolView
              name={{
                ios: focused ? 'house.fill' : 'house',
                android: focused ? 'home_filled' : 'home',
                web: focused ? 'home_filled' : 'home',
              }}
              tintColor={color}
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
            <SymbolView
              name={{
                ios: focused ? 'creditcard.fill' : 'creditcard',
                android: 'account_balance_wallet',
                web: 'account_balance_wallet',
              }}
              tintColor={color}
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
            <SymbolView
              name={{
                ios: focused ? 'bubble.left.and.bubble.right.fill' : 'bubble.left.and.bubble.right',
                android: focused ? 'chat_bubble' : 'chat_bubble_outline',
                web: focused ? 'chat_bubble' : 'chat_bubble_outline',
              }}
              tintColor={color}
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
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              name={{ ios: 'checklist', android: 'checklist', web: 'checklist' }}
              tintColor={color}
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
            <SymbolView
              name={{
                ios: focused ? 'person.crop.circle.fill' : 'person.crop.circle',
                android: 'person',
                web: 'person',
              }}
              tintColor={color}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen name="prayer" options={{ href: null, title: 'Ibadah' }} />
    </Tabs>
  );
}