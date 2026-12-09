import { generateOptimizedPlansLocal } from "./local.js";
import { generatePlansWithGemini } from "./gemini.js";
import { runPostprocess } from "./postprocess.js";
import type { GeneratedPlan, PlanningInputs } from "./types.js";

export type { GeneratedPlan, PlanningInputs } from "./types.js";

export async function generateAllPlans(inputs: PlanningInputs): Promise<{ plans: GeneratedPlan[]; source: "gemini" | "local" }> {
  const localPlans = generateOptimizedPlansLocal(inputs);

  let plans = localPlans;
  let source: "gemini" | "local" = "local";

  const geminiPlans = await generatePlansWithGemini(inputs);
  if (geminiPlans) {
    plans = geminiPlans;
    source = "gemini";
  }

  plans = plans.map((plan) => runPostprocess(plan));

  return { plans, source };
}
