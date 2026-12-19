export const REVEAL_EASE = [0.22, 1, 0.36, 1] as const;
export const WIPE_EASE = [0.76, 0, 0.24, 1] as const;
export const REVEAL_DURATION = 1;
export const WIPE_DURATION = 0.9;

function bezierEase([x1, y1, x2, y2]: readonly [number, number, number, number]) {
  return (x: number) => {
    let low = 0, high = 1, t = x;
    for (let i = 0; i < 14; i++) {
      t = (low + high) / 2;
      const inverse = 1 - t;
      const estimate = 3 * inverse * inverse * t * x1 + 3 * inverse * t * t * x2 + t * t * t;
      if (estimate < x) low = t; else high = t;
    }
    const inverse = 1 - t;
    return 3 * inverse * inverse * t * y1 + 3 * inverse * t * t * y2 + t * t * t;
  };
}
export const REVEAL_GSAP_EASE = bezierEase(REVEAL_EASE);
export const WIPE_GSAP_EASE = bezierEase(WIPE_EASE);
