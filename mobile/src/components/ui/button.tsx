import { TextClassContext } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { cva, type VariantProps } from 'class-variance-authority';
import { useState } from 'react';
import { Animated, Platform, Pressable } from 'react-native';

const buttonVariants = cva(
  cn(
    'group shrink-0 flex-row items-center justify-center gap-2 rounded-lg shadow-none min-h-[44px]',
    Platform.select({
      web: "focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive whitespace-nowrap outline-none transition-all focus-visible:ring-[3px] disabled:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
    })
  ),
  {
    variants: {
      variant: {
        default: cn('bg-primary active:bg-primary/80', Platform.select({ web: 'hover:bg-primary/90' })),
        destructive: cn(
          'bg-destructive active:bg-destructive/80 dark:bg-destructive',
          Platform.select({
            web: 'hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40',
          })
        ),
        outline: cn(
          'border border-border bg-background active:bg-secondary',
          Platform.select({
            web: 'hover:bg-secondary',
          })
        ),
        secondary: cn(
          'border border-border bg-secondary active:bg-accent',
          Platform.select({ web: 'hover:bg-accent' })
        ),
        ghost: cn('active:bg-secondary', Platform.select({ web: 'hover:bg-secondary' })),
        link: '',
      },
      size: {
        default: cn('h-12 px-5 py-2', Platform.select({ web: 'has-[>svg]:px-4' })),
        sm: cn('h-11 gap-2 rounded-md px-3.5', Platform.select({ web: 'has-[>svg]:px-3' })),
        lg: cn('h-13 rounded-xl px-6', Platform.select({ web: 'has-[>svg]:px-5' })),
        icon: 'h-12 w-12',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

const buttonTextVariants = cva(
  cn(
    'text-sm font-semibold',
    Platform.select({ web: 'pointer-events-none transition-colors' })
  ),
  {
    variants: {
      variant: {
        default: 'text-primary-foreground',
        destructive: 'text-destructive-foreground',
        outline: cn(
          'text-foreground group-active:text-accent-foreground'
        ),
        secondary: 'text-secondary-foreground',
        ghost: 'group-active:text-accent-foreground',
        link: cn(
          'text-primary group-active:underline',
          Platform.select({ web: 'underline-offset-4 hover:underline' })
        ),
      },
      size: {
        default: '',
        sm: '',
        lg: '',
        icon: '',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

type ButtonProps = React.ComponentProps<typeof Pressable> & React.RefAttributes<typeof Pressable> & VariantProps<typeof buttonVariants>;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function Button({ className, variant, size, style, onPressIn, onPressOut, ...props }: ButtonProps) {
  const [scale] = useState(() => new Animated.Value(1));

  function animate(toValue: number, duration: number) {
    Animated.timing(scale, { toValue, duration, useNativeDriver: true }).start();
  }

  const animatedStyle =
    typeof style === 'function' ? style : [style, { transform: [{ scale }] }];

  return (
    <TextClassContext.Provider value={buttonTextVariants({ variant, size })}>
      <AnimatedPressable
        className={cn(props.disabled && 'opacity-45', buttonVariants({ variant, size }), className)}
        role="button"
        {...props}
        onPressIn={(event) => {
          if (!props.disabled) animate(0.97, 90);
          onPressIn?.(event);
        }}
        onPressOut={(event) => {
          animate(1, 120);
          onPressOut?.(event);
        }}
        style={animatedStyle as React.ComponentProps<typeof AnimatedPressable>['style']}
      />
    </TextClassContext.Provider>
  );
}

export { Button, buttonTextVariants, buttonVariants };
export type { ButtonProps };
