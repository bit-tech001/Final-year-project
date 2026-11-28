import { motion, useReducedMotion } from 'motion/react';

export function AmbientGlassBackground() {
  const reduce = useReducedMotion();

  return (
    <span
      aria-hidden="true"
      data-testid="ambient-glass-bg"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-gradient-to-br from-[#ECF2FA] via-[#F4F7FC] to-[#E6EEF9]"
    >
      {/* Subtle radial base wash */}
      <span
        className="absolute inset-0 opacity-80"
        style={{
          backgroundImage:
            'radial-gradient(circle at 18% 15%, rgba(29, 78, 216, 0.08), transparent 46%), radial-gradient(circle at 82% 80%, rgba(56, 189, 248, 0.1), transparent 48%)',
        }}
      />

      {/* Smooth looping frosted color orb 1 (Cobalt Blue) */}
      <motion.span
        className="absolute -top-24 left-[14%] h-[420px] w-[420px] rounded-full bg-[#3B82F6]/18 blur-[90px] will-change-transform"
        animate={
          reduce
            ? undefined
            : {
                x: [0, 75, 25, -45, 0],
                y: [0, 45, 90, 30, 0],
                scale: [1, 1.08, 0.96, 1.04, 1],
              }
        }
        transition={
          reduce
            ? undefined
            : {
                duration: 20,
                repeat: Infinity,
                ease: 'easeInOut',
              }
        }
      />

      {/* Smooth looping frosted color orb 2 (Soft Cyan / Sky) */}
      <motion.span
        className="absolute top-[32%] right-[6%] h-[380px] w-[380px] rounded-full bg-[#38BDF8]/18 blur-[88px] will-change-transform"
        animate={
          reduce
            ? undefined
            : {
                x: [0, -70, -30, 50, 0],
                y: [0, -50, 45, 70, 0],
                scale: [1, 0.94, 1.07, 0.98, 1],
              }
        }
        transition={
          reduce
            ? undefined
            : {
                duration: 24,
                repeat: Infinity,
                ease: 'easeInOut',
              }
        }
      />

      {/* Smooth looping frosted color orb 3 (Deep Indigo / Navy tint) */}
      <motion.span
        className="absolute -bottom-28 left-[38%] h-[440px] w-[440px] rounded-full bg-[#6366F1]/14 blur-[96px] will-change-transform"
        animate={
          reduce
            ? undefined
            : {
                x: [0, -55, 65, 25, 0],
                y: [0, -60, -20, -70, 0],
                scale: [1, 1.06, 0.95, 1.03, 1],
              }
        }
        transition={
          reduce
            ? undefined
            : {
                duration: 22,
                repeat: Infinity,
                ease: 'easeInOut',
              }
        }
      />

      {/* Clean rotating geometric loop rings */}
      <motion.span
        className="absolute -right-32 -top-32 h-[540px] w-[540px] rounded-full border border-[#1D4ED8]/10 will-change-transform"
        animate={reduce ? undefined : { rotate: 360 }}
        transition={
          reduce
            ? undefined
            : {
                duration: 48,
                repeat: Infinity,
                ease: 'linear',
              }
        }
      >
        <span className="absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#3B82F6]/35 shadow-[0_0_12px_rgba(59,130,246,0.35)]" />
      </motion.span>

      <motion.span
        className="absolute -bottom-44 left-[18%] h-[620px] w-[620px] rounded-full border border-[#0F2544]/[0.07] will-change-transform"
        animate={reduce ? undefined : { rotate: -360 }}
        transition={
          reduce
            ? undefined
            : {
                duration: 60,
                repeat: Infinity,
                ease: 'linear',
              }
        }
      >
        <span className="absolute bottom-0 left-1/2 h-2 w-2 -translate-x-1/2 translate-y-1/2 rounded-full bg-[#38BDF8]/45" />
      </motion.span>
    </span>
  );
}
