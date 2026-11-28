import React from 'react';
import { type LucideIcon, Sun, Moon, Star, Earth } from 'lucide-react';
import { cn } from '@/src/lib/utils';

export interface OrbitingCirclesProps {
  className?: string;
  children?: React.ReactNode;
  reverse?: boolean;
  duration?: number;
  delay?: number;
  radius?: number;
  path?: boolean;
  iconSize?: number;
  speed?: number;
}

export function OrbitingCircleIcons({
  className,
  children,
  reverse = false,
  duration = 20,
  delay = 0,
  radius = 132,
  path = true,
  iconSize = 30,
  speed = 1,
}: OrbitingCirclesProps) {
  const calculatedDuration = duration / speed;
  const count = React.Children.count(children) || 1;

  return (
    <>
      {path && (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="pointer-events-none absolute inset-0 size-full"
          aria-hidden="true"
        >
          <circle
            className="stroke-[#0F2544]/10 stroke-1"
            cx="50%"
            cy="50%"
            r={radius}
            fill="none"
          />
        </svg>
      )}
      {React.Children.map(children, (child, index) => {
        const angle = (360 / count) * index;
        return (
          <div
            style={
              {
                '--angle': `${angle}deg`,
                '--radius': `${radius}px`,
                position: 'absolute',
                width: `${iconSize}px`,
                height: `${iconSize}px`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '50%',
                transformOrigin: 'center center',
                animation: `orbit ${calculatedDuration}s linear ${delay ? `-${delay}s` : '0s'} infinite ${
                  reverse ? 'reverse' : 'normal'
                }`,
              } as React.CSSProperties
            }
            className={cn('orbit-anim pointer-events-none', className)}
          >
            {child}
          </div>
        );
      })}
    </>
  );
}

type IconData = {
  IconComponent: LucideIcon;
  bgColor: string;
  textColor: string;
  label: string;
};

const outerRingIcons: IconData[] = [
  { IconComponent: Sun, bgColor: 'bg-orange-400/15', textColor: 'text-orange-500', label: 'Sun' },
  { IconComponent: Earth, bgColor: 'bg-blue-500/15', textColor: 'text-blue-600', label: 'Earth' },
  { IconComponent: Star, bgColor: 'bg-red-500/15', textColor: 'text-red-500', label: 'Star' },
  { IconComponent: Moon, bgColor: 'bg-teal-400/15', textColor: 'text-teal-600', label: 'Moon' },
];

const innerRingIcons: IconData[] = [
  { IconComponent: Earth, bgColor: 'bg-blue-500/15', textColor: 'text-blue-600', label: 'Earth' },
  { IconComponent: Star, bgColor: 'bg-red-500/15', textColor: 'text-red-500', label: 'Star' },
  { IconComponent: Moon, bgColor: 'bg-teal-400/15', textColor: 'text-teal-600', label: 'Moon' },
  { IconComponent: Sun, bgColor: 'bg-orange-400/15', textColor: 'text-orange-500', label: 'Sun' },
];

export function OrbitingCirclesBackground({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden',
        className
      )}
    >
      <div className="relative flex size-full items-center justify-center">
        <OrbitingCircleIcons radius={102} duration={22} iconSize={28}>
          {outerRingIcons.map(({ IconComponent, bgColor, textColor, label }) => (
            <div key={`outer-${label}`} className={cn('p-1.5 rounded-full backdrop-blur-[2px]', bgColor, textColor)}>
              <IconComponent className="size-3.5" />
            </div>
          ))}
        </OrbitingCircleIcons>

        <OrbitingCircleIcons radius={80} duration={20} reverse speed={2} iconSize={24}>
          {innerRingIcons.map(({ IconComponent, bgColor, textColor, label }) => (
            <div key={`inner-${label}`} className={cn('p-1 rounded-full backdrop-blur-[2px]', bgColor, textColor)}>
              <IconComponent className="size-3" />
            </div>
          ))}
        </OrbitingCircleIcons>
      </div>
    </div>
  );
}
