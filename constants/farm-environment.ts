/**
 * Defines the environmental conditions that affect mealworm growth rate.
 *
 * Each condition has:
 *   - an optimal range (full multiplier bonus)
 *   - an acceptable range (partial bonus)
 *   - min/max slider bounds
 *
 * The final growth multiplier is the average score across all three
 * conditions, mapped onto a 0.5x – 2.0x range.
 */

export interface EnvironmentCondition {
  /** Unique key — used as the Firebase field name */
  key: 'temperature' | 'humidity' | 'food';
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  /** Default value shown on first load */
  defaultValue: number;
  /** Range where score = 1.0 (perfect) */
  optimal: { low: number; high: number };
  /** Range where score > 0 (acceptable) */
  acceptable: { low: number; high: number };
}

export const ENVIRONMENT_CONDITIONS: EnvironmentCondition[] = [
  {
    key: 'temperature',
    label: 'Temperature',
    unit: '°C',
    min: 10,
    max: 40,
    step: 1,
    defaultValue: 25,
    optimal: { low: 25, high: 30 },
    acceptable: { low: 20, high: 35 },
  },
  {
    key: 'humidity',
    label: 'Humidity',
    unit: '%',
    min: 20,
    max: 90,
    step: 1,
    defaultValue: 60,
    optimal: { low: 50, high: 70 },
    acceptable: { low: 40, high: 80 },
  },
  {
    key: 'food',
    label: 'Food Level',
    unit: '%',
    min: 0,
    max: 100,
    step: 5,
    defaultValue: 75,
    optimal: { low: 70, high: 100 },
    acceptable: { low: 40, high: 70 },
  },
];

export interface FarmEnvironmentState {
  temperature: number;
  humidity: number;
  food: number;
}

export const DEFAULT_ENVIRONMENT: FarmEnvironmentState = {
  temperature: 25,
  humidity: 60,
  food: 75,
};

/**
 * Scores a single condition value on a 0–1 scale:
 *   1.0  = within optimal range
 *   0.5  = within acceptable but outside optimal
 *   0.0  = outside acceptable range
 */
export function scoreCondition(
  value: number,
  condition: EnvironmentCondition,
): number {
  const { optimal, acceptable } = condition;

  if (value >= optimal.low && value <= optimal.high) return 1.0;
  if (value >= acceptable.low && value <= acceptable.high) return 0.5;
  return 0.0;
}

/**
 * Formula:
 *   avgScore = mean of all condition scores (0–1)
 *   multiplier = 0.5 + (avgScore * 1.5)   → maps [0,1] → [0.5, 2.0]
 */
export function calculateGrowthMultiplier(env: FarmEnvironmentState): number {
  const scores = ENVIRONMENT_CONDITIONS.map((c) => scoreCondition(env[c.key], c));
  const avg = scores.reduce((sum, s) => sum + s, 0) / scores.length;
  const multiplier = 0.5 + avg * 1.5;
  return Math.round(multiplier * 100) / 100; // round to 2 dp
}

/**
 * Returns a human-readable label for the current multiplier.
 */
export function getMultiplierLabel(multiplier: number): {
  label: string;
  color: string;
} {
  if (multiplier >= 1.8) return { label: 'Excellent', color: '#0E7C81' };
  if (multiplier >= 1.3) return { label: 'Good',      color: '#21B5BC' };
  if (multiplier >= 0.9) return { label: 'Fair',      color: '#B8860B' };
  return                        { label: 'Poor',      color: '#B82329' };
}

/**
 * Returns a plain-English tip for whichever condition is scoring worst.
 */
export function getEnvironmentTip(env: FarmEnvironmentState): string {
  let worstKey: EnvironmentCondition['key'] = 'temperature';
  let worstScore = 2;

  for (const c of ENVIRONMENT_CONDITIONS) {
    const s = scoreCondition(env[c.key], c);
    if (s < worstScore) {
      worstScore = s;
      worstKey = c.key;
    }
  }

  if (worstScore === 1) return 'All conditions are optimal — great work!';

  const tips: Record<EnvironmentCondition['key'], string> = {
    temperature: 'Aim for 25–30 °C for the fastest larval growth.',
    humidity:    'Keep humidity between 50–70% to prevent mold and dehydration.',
    food:        'Top up food to above 70% to maintain peak growth.',
  };

  return tips[worstKey];
}