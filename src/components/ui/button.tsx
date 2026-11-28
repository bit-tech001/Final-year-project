import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import { cn } from '@/src/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] cursor-pointer shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-[#0F2544] text-white hover:bg-[#173660] shadow-xs',
        lime: 'bg-[#DBEAFE] text-[#0F2544] hover:bg-[#BFDBFE] font-semibold',
        cobalt: 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF] shadow-xs',
        outline:
          'border border-[#CBD5E1] bg-white text-[#0B192C] hover:bg-[#F8FAFC] hover:border-[#94A3B8]',
        secondary: 'bg-[#E8EEF7] text-[#0F2544] hover:bg-[#DCE6F5]',
        ghost: 'text-[#475569] hover:bg-[#EEF2F7] hover:text-[#0B192C]',
        destructive: 'bg-[#DC2626] text-white hover:bg-[#B91C1C]',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 rounded-md px-3 text-xs',
        lg: 'h-10 rounded-lg px-5 text-sm',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type = 'button', ...props }, ref) => {
    const Comp = asChild ? Slot.Root : 'button';
    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : type}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
