import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { RotateCcwIcon, SparklesIcon } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import type { InsightsTurn } from '@/src/lib/academics';

interface AnimatedInsightsListProps {
  turns: readonly InsightsTurn[];
  scriptKey: string;
  title?: string;
  className?: string;
}

export function AnimatedInsightsList({
  turns,
  scriptKey,
  title = 'Insights assistant',
  className,
}: AnimatedInsightsListProps) {
  const reduce = useReducedMotion();
  const [count, setCount] = useState(1);

  useEffect(() => {
    setCount(1);
  }, [scriptKey]);

  const done = count >= turns.length;
  const nextIsAssistant = !done && turns[count]?.from === 'assistant';

  useEffect(() => {
    if (done) return;
    const timer = window.setTimeout(
      () => setCount((value) => value + 1),
      nextIsAssistant ? 1600 : 1100
    );
    return () => window.clearTimeout(timer);
  }, [count, done, nextIsAssistant]);

  const enter = reduce
    ? { initial: false as const, animate: { opacity: 1, y: 0, scale: 1 } }
    : {
        initial: { opacity: 0, y: 12, scale: 0.98 },
        animate: { opacity: 1, y: 0, scale: 1 },
      };

  const visibleTurns = turns.slice(0, count);

  return (
    <div
      data-testid="animated-insights-assistant"
      className={cn(
        'flex w-full flex-col rounded-xl border border-[#E2E8F0] bg-white overflow-hidden',
        className
      )}
    >
      <div className="flex items-center justify-between border-b border-[#EEF2F7] bg-[#F8FAFC] px-3.5 py-2.5">
        <span className="flex items-center gap-2 text-xs font-semibold text-[#0B192C]">
          <SparklesIcon className="size-3.5 text-[#1D4ED8]" />
          {title}
        </span>
        <button
          type="button"
          onClick={() => setCount(1)}
          aria-label="Replay conversation"
          title="Replay conversation"
          className="flex size-7 cursor-pointer items-center justify-center rounded-lg text-[#5B6B82] transition-colors hover:bg-[#E2E8F0]/70 hover:text-[#0B192C]"
        >
          <RotateCcwIcon className="size-3.5" />
        </button>
      </div>

      <div className="flex flex-col gap-2.5 p-3.5 min-h-[210px]">
        <AnimatePresence initial={false} mode="popLayout">
          {visibleTurns.map((item) => (
            <motion.div
              key={item.id}
              layout={!reduce}
              {...enter}
              transition={{ type: 'spring', stiffness: 420, damping: 30, mass: 0.85 }}
              className={cn(
                'max-w-[90%] rounded-2xl px-3 py-2 text-xs leading-relaxed',
                item.from === 'user'
                  ? 'self-end rounded-br-sm bg-[#0F2544] text-white'
                  : 'self-start rounded-bl-sm border border-[#DBEAFE] bg-[#EFF6FF] text-[#0B192C]'
              )}
            >
              {item.text}
            </motion.div>
          ))}

          {!done && nextIsAssistant && (
            <motion.div
              key={`typing-${scriptKey}-${count}`}
              layout={!reduce}
              {...enter}
              exit={reduce ? undefined : { opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              aria-label="Assistant is typing"
              className="self-start flex items-center gap-1 rounded-2xl rounded-bl-sm border border-[#E2E8F0] bg-[#F4F7FB] px-3 py-2.5"
            >
              {[0, 1, 2].map((dot) => (
                <motion.span
                  key={dot}
                  className="size-1.5 rounded-full bg-[#1D4ED8]/70"
                  animate={
                    reduce
                      ? { opacity: 0.7 }
                      : { y: [0, -3, 0], opacity: [0.45, 1, 0.45] }
                  }
                  transition={
                    reduce
                      ? undefined
                      : {
                          duration: 0.8,
                          repeat: Infinity,
                          delay: dot * 0.15,
                          ease: 'easeInOut',
                        }
                  }
                />
              ))}
              <span className="sr-only">Assistant is typing</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
