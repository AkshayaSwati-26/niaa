import type { ReactNode } from "react";

export type ShapeVariant = "notch" | "mihrab" | "leaf" | "oval" | "multifoil";

const shapePaths: Record<ShapeVariant, string> = {
  notch: "M0 1 L0 .16 C0 .07 .05 .05 .12 .05 L.28 .05 C.38 .05 .38 0 .5 0 C.62 0 .62 .05 .72 .05 L.88 .05 C.95 .05 1 .07 1 .16 L1 1 Z",
  mihrab: "M0 1 L0 .42 C0 .30 .08 .24 .16 .20 C.26 .15 .38 .10 .5 0 C.62 .10 .74 .15 .84 .20 C.92 .24 1 .30 1 .42 L1 1 Z",
  leaf: "M0 0 H.76 C.91 0 1 .07 1 .22 V.78 C1 .93 .93 1 .78 1 H.24 C.09 1 0 .93 0 .78 V.22 C0 .07 .09 0 .24 0 Z",
  oval: "M.5 0 C.78 0 1 .22 1 .5 C1 .78 .78 1 .5 1 C.22 1 0 .78 0 .5 C0 .22 .22 0 .5 0 Z",
  multifoil: "M0 1 L0 .48 C0 .42 .04 .39 .08 .39 C.05 .31 .08 .25 .16 .24 C.14 .16 .20 .12 .27 .14 C.25 .06 .34 .03 .41 .07 C.46 .02 .54 .02 .59 .07 C.66 .03 .75 .06 .73 .14 C.80 .12 .86 .16 .84 .24 C.92 .25 .95 .31 .92 .39 C.96 .39 1 .42 1 .48 L1 1 Z",
};

const ratios: Partial<Record<ShapeVariant, string>> = { notch: "3 / 4", mihrab: "3 / 4", oval: "3 / 4", multifoil: "3 / 4" };

export function ShapeDefinitions() {
  return <svg aria-hidden="true" className="pointer-events-none absolute h-0 w-0 overflow-hidden" focusable="false">
    <defs>{(Object.keys(shapePaths) as ShapeVariant[]).map((variant) => <clipPath key={variant} id={`niaa-${variant}`} clipPathUnits="objectBoundingBox"><path d={shapePaths[variant]} /></clipPath>)}</defs>
  </svg>;
}

export function ShapeFrame({ variant, children, className = "", doubleLine = true, ...attributes }: { variant: ShapeVariant; children: ReactNode; className?: string; doubleLine?: boolean; [key: string]: any }) {
  const d = shapePaths[variant];
  return <div className={`shape-frame relative isolate ${className}`} style={ratios[variant] ? { aspectRatio: ratios[variant] } : undefined} {...attributes}>
    <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `url(#niaa-${variant})` }}>{children}</div>
    <svg aria-hidden="true" focusable="false" viewBox="0 0 1 1" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
      {doubleLine && <path d={d} transform="translate(-.012 -.012) scale(1.024 1.024)" fill="none" stroke="var(--champagne)" strokeWidth=".006" vectorEffect="non-scaling-stroke" opacity=".9" />}
      <path d={d} fill="none" stroke="var(--antique-gold)" strokeWidth=".004" vectorEffect="non-scaling-stroke" />
    </svg>
  </div>;
}
