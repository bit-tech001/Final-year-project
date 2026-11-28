import React, { useMemo, useRef } from 'react';
import { cn } from '@/src/lib/utils';

interface CodeEditorPaneProps {
  value: string;
  onChange: (next: string) => void;
  onRunShortcut?: () => void;
  onSubmitShortcut?: () => void;
  fontSize?: 'sm' | 'md';
  className?: string;
}

export function CodeEditorPane({
  value,
  onChange,
  onRunShortcut,
  onSubmitShortcut,
  fontSize = 'sm',
  className,
}: CodeEditorPaneProps) {
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const lineNumbers = useMemo(() => {
    const count = Math.max(12, value.split('\n').length);
    return Array.from({ length: count }, (_, idx) => idx + 1);
  }, [value]);

  function handleScroll(e: React.UIEvent<HTMLTextAreaElement>) {
    if (gutterRef.current) {
      gutterRef.current.scrollTop = e.currentTarget.scrollTop;
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      if (e.shiftKey) {
        onSubmitShortcut?.();
      } else {
        onRunShortcut?.();
      }
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const updated = value.slice(0, start) + '  ' + value.slice(end);
      onChange(updated);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 2;
          textareaRef.current.selectionEnd = start + 2;
        }
      });
    }
  }

  const textClass = fontSize === 'md' ? 'text-[13.5px] leading-6' : 'text-[12.5px] leading-[22px]';

  return (
    <div
      className={cn(
        'flex rounded-xl border border-[#1E3A63] bg-[#0B192C] overflow-hidden shadow-xs',
        className
      )}
    >
      <div
        ref={gutterRef}
        aria-hidden="true"
        className={cn(
          'w-11 shrink-0 select-none overflow-hidden bg-[#071120] border-r border-[#162C4A] py-3.5 pr-2.5 text-right font-mono text-[#64748B] tabular-nums h-[290px]',
          textClass
        )}
      >
        {lineNumbers.map((num) => (
          <div key={num}>{num}</div>
        ))}
      </div>
      <textarea
        ref={textareaRef}
        aria-label="Code editor"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onScroll={handleScroll}
        onKeyDown={handleKeyDown}
        wrap="off"
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        className={cn(
          'flex-1 resize-none whitespace-pre bg-[#0B192C] px-4 py-3.5 font-mono text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none h-[290px] overflow-auto',
          textClass
        )}
      />
    </div>
  );
}
