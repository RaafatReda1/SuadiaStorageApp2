export const motionTokens = {
  duration: {
    fast: 0.14,
    normal: 0.24,
    slow: 0.36,
  },
  easing: {
    smooth: [0.23, 1, 0.32, 1] as const,
  },
  spring: {
    snappy: { type: 'spring' as const, stiffness: 420, damping: 32 },
    gentle: { type: 'spring' as const, stiffness: 280, damping: 28 },
  },
};
