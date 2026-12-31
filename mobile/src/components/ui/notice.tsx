import { View } from 'react-native';

import { cn } from '@/lib/utils';

import { Text } from '@/components/ui/text';
type NoticeTone = 'success' | 'error';

type NoticeProps = {
  message: string;
  tone?: NoticeTone;
  className?: string;
};

export function Notice({ message, tone = 'success', className }: NoticeProps) {
  const isError = tone === 'error';
  return (
    <View
      className={cn(
        'flex-row items-start gap-3 rounded-2xl border px-4 py-3',
        isError ? 'border-destructive/30 bg-destructive/10' : 'border-border bg-accent',
        className
      )}>
      <View
        className={cn(
          'mt-1.5 h-1.5 w-1.5 rounded-full',
          isError ? 'bg-destructive' : 'bg-highlight'
        )}
      />
      <Text
        accessibilityLiveRegion={isError ? undefined : 'polite'}
        accessibilityRole={isError ? 'alert' : undefined}
        className={cn(
          'flex-1 text-sm leading-5',
          isError ? 'text-destructive' : 'text-foreground'
        )}>
        {message}
      </Text>
    </View>
  );
}
