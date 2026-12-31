import { Tabs } from 'expo-router';
import { SymbolView } from '@/components/ui/icon';
import { Children, isValidElement, useState } from 'react';
import { Animated, Pressable, View, type ColorValue } from 'react-native';

import { useAppTheme } from '@/contexts/theme-context';
import { appColors } from '@/lib/app-theme';

const activeSquare = '#EEF1F4';

type TabIconProps = {
  focused: boolean;
  color: ColorValue;
  name: React.ComponentProps<typeof SymbolView>['name'];
  solidName?: React.ComponentProps<typeof SymbolView>['name'];
};

function TabIcon({ focused, color, name, solidName }: TabIconProps) {
  const colors = appColors[useAppTheme().mode];
  return (
    <SymbolView
      filled={focused}
      name={focused && solidName ? solidName : name}
      size={25}
      tintColor={focused ? colors.brand : color}
    />
  );
}

type TabBarButtonProps = {
  children?: React.ReactNode;
  onPress?: React.ComponentProps<typeof Pressable>['onPress'];
  accessibilityState?: { selected?: boolean };
  'aria-selected'?: boolean;
  ariaSelected?: boolean;
};

function focusedFromChildren(children: React.ReactNode): boolean | undefined {
  let result: boolean | undefined;
  Children.forEach(children, (child) => {
    if (result !== undefined || !isValidElement(child)) return;
    if (child.type === TabIcon) {
      const focusedProp = (child.props as { focused?: boolean }).focused;
      if (typeof focusedProp === 'boolean') result = focusedProp;
      return;
    }
    const iconProps = child.props as { activeOpacity?: number; focused?: boolean };
    if (typeof iconProps.focused === 'boolean') {
      result = iconProps.focused;
      return;
    }
    if (typeof iconProps.activeOpacity === 'number') {
      result = iconProps.activeOpacity > 0.5;
      return;
    }
    const nestedProps = child.props as { children?: React.ReactNode };
    if (nestedProps && typeof nestedProps === 'object' && 'children' in nestedProps) {
      const nested = focusedFromChildren(nestedProps.children);
      if (nested !== undefined) result = nested;
    }
  });
  return result;
}

function TabBarButton(props: TabBarButtonProps) {
  const { children, onPress } = props;
  const [scale] = useState(() => new Animated.Value(1));
  const [pressed, setPressed] = useState(false);
  const focused =
    focusedFromChildren(children) ??
    props.accessibilityState?.selected ??
    props['aria-selected'] ??
    props.ariaSelected ??
    false;

  function animate(toValue: number, duration: number) {
    Animated.timing(scale, {
      toValue,
      duration,
      useNativeDriver: true,
    }).start();
  }

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={props.accessibilityState}
      className="flex-1 items-center justify-center"
      onPress={onPress}
      style={{ flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' }}
      onPressIn={() => {
        setPressed(true);
        animate(0.94, 90);
      }}
      onPressOut={() => {
        setPressed(false);
        animate(1, 120);
      }}>
      <Animated.View
        style={{
          transform: [{ scale }],
          opacity: pressed ? 0.85 : 1,
          width: '100%',
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: focused ? activeSquare : 'transparent',
        }}>
        {children}
      </Animated.View>
      {focused || pressed ? (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 3,
            borderRadius: 2,
            backgroundColor: '#2C5478',
          }}
        />
      ) : null}
    </Pressable>
  );
}

export default function TabsLayout() {
  const colors = appColors[useAppTheme().mode];
  const barHeight = 62;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: '#636E7B',
        tabBarShowLabel: false,
        tabBarHideOnKeyboard: true,
        tabBarButton: (props) => <TabBarButton {...props} />,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          elevation: 0,
          height: barHeight,
          paddingHorizontal: 0,
          paddingTop: 0,
          paddingBottom: 0,
          shadowOpacity: 0,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Beranda',
          tabBarAccessibilityLabel: 'Beranda',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon
              color={color}
              focused={focused}
              name={{ ios: 'house', android: 'home', web: 'home' }}
              solidName={{ ios: 'house.fill', android: 'home', web: 'home' }}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="finance"
        options={{
          title: 'Keuangan',
          tabBarAccessibilityLabel: 'Keuangan',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon
              color={color}
              focused={focused}
              name={{
                ios: 'creditcard',
                android: 'account_balance_wallet',
                web: 'account_balance_wallet',
              }}
              solidName={{
                ios: 'creditcard.fill',
                android: 'account_balance_wallet',
                web: 'account_balance_wallet',
              }}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="assistant"
        options={{
          title: 'Asisten',
          tabBarAccessibilityLabel: 'Asisten AI',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon
              color={color}
              focused={focused}
              name={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }}
              solidName={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="planner"
        options={{
          title: 'Planner',
          tabBarAccessibilityLabel: 'Planner',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon
              color={color}
              focused={focused}
              name={{ ios: 'list.bullet.clipboard', android: 'assignment', web: 'assignment' }}
              solidName={{
                ios: 'list.bullet.clipboard.fill',
                android: 'assignment',
                web: 'assignment',
              }}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarAccessibilityLabel: 'Profil',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon
              color={color}
              focused={focused}
              name={{ ios: 'person', android: 'person', web: 'person' }}
              solidName={{ ios: 'person.fill', android: 'person', web: 'person' }}
            />
          ),
        }}
      />
      <Tabs.Screen name="prayer" options={{ href: null, title: 'Ibadah' }} />
    </Tabs>
  );
}
