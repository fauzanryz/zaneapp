import { Text, TextClassContext } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { Platform, StyleSheet, View } from 'react-native';

const cardElevation = Platform.select({
  ios: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
  },
  android: { elevation: 2 },
  default: {},
});

const subtleElevation = Platform.select({
  ios: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  android: { elevation: 1 },
  default: {},
});

function Card({
  className,
  variant = 'default',
  style,
  ...props
}: React.ComponentProps<typeof View> &
  React.RefAttributes<View> & { variant?: 'default' | 'subtle' }) {
  const variants = {
    default: 'flex flex-col gap-4 rounded-2xl border border-border bg-card py-4',
    subtle: 'flex flex-col gap-3 rounded-xl border border-transparent bg-card py-3',
  };
  return (
    <TextClassContext.Provider value="text-card-foreground">
      <View
        className={cn(variants[variant], className)}
        style={[variant === 'default' ? styles.elevation : styles.subtleElevation, style]}
        {...props}
      />
    </TextClassContext.Provider>
  );
}

const styles = StyleSheet.create({
  elevation: cardElevation ?? {},
  subtleElevation: subtleElevation ?? {},
});

function CardHeader({ className, ...props }: React.ComponentProps<typeof View> & React.RefAttributes<View>) {
  return <View className={cn('flex flex-col gap-1 px-5', className)} {...props} />;
}

function CardTitle({
  className,
  ref,
  ...props
}: React.ComponentProps<typeof Text> & React.RefAttributes<typeof Text>) {
  return (
    <Text
      ref={ref}
      role="heading"
      aria-level={3}
      className={cn('font-semibold leading-tight', className)}
      {...props}
    />
  );
}

function CardDescription({
  className,
  ...props
}: React.ComponentProps<typeof Text> & React.RefAttributes<typeof Text>) {
  return <Text className={cn('text-muted-foreground text-[13px] leading-5', className)} {...props} />;
}

function CardContent({ className, ...props }: React.ComponentProps<typeof View> & React.RefAttributes<View>) {
  return <View className={cn('px-5', className)} {...props} />;
}

function CardFooter({ className, ...props }: React.ComponentProps<typeof View> & React.RefAttributes<View>) {
  return <View className={cn('flex flex-row items-center px-5', className)} {...props} />;
}

export { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle };
