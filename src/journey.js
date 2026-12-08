import { CatmullRomCurve3, Vector3 } from "three";

export const roadTexts = [
  "طلبك.",
  "جبنالك كل غراضك",
  "سرعة وثقة من منطقتك.",
  "صرنا قريبين.",
  "وصل الطلب لبابك.",
];

export const markerPositions = roadTexts.map((_, index) => 0.08 + index * 0.21);
export const supermarket = { x: 13, z: -20, width: 8, depth: 6 };

export function createRoute() {
  const route = new CatmullRomCurve3(
    [
      [-25, 20],
      [-15, 20],
      [-6, 18],
      [0, 10],
      [0, -3],
      [1, -19],
      [4, -28],
      [13, -30],
      [23, -29],
      [29, -36],
      [28, -44],
      [22, -49],
    ].map(([x, z]) => new Vector3(x, 0.08, z)),
    false,
    "centripetal",
  );
  route.arcLengthDivisions = 1200;
  return route;
}

export function journeyPosition(progress) {
  const ease = (a, b, value) => {
    const t = Math.max(0, Math.min(1, (value - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  // Pause alongside the pickup shop, then continue along the longer town road.
  return progress < 0.26
    ? 0.08 * ease(0.15, 0.26, progress)
    : progress < 0.32
      ? 0.08
      : 0.08 + 0.88 * ease(0.32, 0.79, progress);
}

