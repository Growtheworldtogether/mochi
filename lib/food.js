// Portions: daily calories from her weight and age (the usual vet starting point), split across her foods and meals.
import { cache } from 'react';
import { q, one } from './db.js';
import { weeks } from './kitten.js';

/**
 * Resting energy (kcal/day) = 70 × weight(kg)^0.75. Young kittens need 2.5 to 3 times that; 2.5 is used until ~4 months
 * (it matches common feeding tables, about 160 kcal a day at 0.9 kg), then 2 until a year, then 1.2 for an indoor adult.
 */
export function dailyKcal(weightG, ageWeeks) {
  const kg = weightG / 1000;
  const rer = 70 * Math.pow(kg, 0.75);
  const factor = ageWeeks < 17 ? 2.5 : ageWeeks < 52 ? 2 : 1.2;
  return Math.round(rer * factor);
}

export function gramsForKcal(kcal, kcalPer100g) {
  return kcalPer100g > 0 ? (kcal / kcalPer100g) * 100 : 0;
}

/** Her portion plan today, or why there is none yet. meals: how many meals today. */
const latestWeightAndFoods = cache(() => Promise.all([
  one('SELECT weight_g, logged_on FROM health_logs WHERE weight_g IS NOT NULL ORDER BY logged_on DESC LIMIT 1'),
  q('SELECT * FROM foods WHERE active = 1 ORDER BY id'),
]));

export async function portionPlan(s, now, meals) {
  const [w, rows] = await latestWeightAndFoods();
  const foods = rows.map((f) => ({ ...f, kcal_per_100g: Number(f.kcal_per_100g) }));
  if (!w) return { ready: false, why: 'weight', foods };
  if (!foods.length) return { ready: false, why: 'food', weightG: w.weight_g, foods };
  const kcal = dailyKcal(w.weight_g, weeks(s, now));
  const total = foods.reduce((a, f) => a + Number(f.share), 0) || 100;
  const out = foods.map((f) => {
    const share = Number(f.share) / total;
    const g = gramsForKcal(kcal * share, f.kcal_per_100g);
    const perMeal = meals ? g / meals : g;
    const chart = f.chart_g_per_day ? Number(f.chart_g_per_day) : null;
    return {
      ...f,
      kcal: Math.round(kcal * share),
      gPerDay: Math.round(g),
      gPerMeal: Math.round(perMeal),
      unitsPerDay: f.unit_g ? Math.round((g / f.unit_g) * 10) / 10 : null,
      chart,
      chartGap: chart ? Math.round(((g - chart * share) / (chart * share)) * 100) : null,
    };
  });
  return { ready: true, weightG: w.weight_g, weighedOn: w.logged_on, kcal, meals, foods: out };
}

/** "22 g wet + 6 g dry" for a meal task. */
export function mealText(plan) {
  if (!plan?.ready) return null;
  return plan.foods.map((f) => `${f.gPerMeal} g ${f.kind}`).join(' + ');
}

/** Meals a day for her age now (from her meal tasks), not just the ones left today. */
export async function mealsPerDay(s, now) {
  const { allTasks } = await import('./tasks.js');
  const { feedingStage } = await import('./kitten.js');
  return feedingStage(s, await allTasks(), now).meals || 1;
}
