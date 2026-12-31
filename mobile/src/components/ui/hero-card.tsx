import { Platform, useColorScheme, View } from 'react-native';

const elevation = Platform.select({
  ios: {
    shadowColor: '#0F2F52',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
  },
  android: { elevation: 3 },
  default: {},
});

export function HeroCard({
  className,
  children,
  style,
  ...props
}: React.ComponentProps<typeof View> & React.RefAttributes<View>) {
  const isDark = useColorScheme() === 'dark';
  return (
    <View
      className={`overflow-hidden rounded-3xl bg-primary ${className ?? ''}`}
      style={[elevation, isDark ? { backgroundColor: '#16385C' } : null, style]}
      {...props}>
      <View className="h-[3px] w-full bg-destructive" />
      {children}
    </View>
  );
}
