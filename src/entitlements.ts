// Plan limits live here, in one place. A paid plan is not offered yet, so nothing in the UI enforces
// these limits. They are defined now so that every limited feature goes through this module later,
// and so the plan field already exists on the space document (the client can never change it:
// see firestore.rules).

export type Plan = 'free' | 'premium'

export interface PlanLimits {
  maxMembers: number
  maxProjects: number
}

export const PLAN_LIMITS: Record<Plan, PlanLimits> = {
  free: { maxMembers: 6, maxProjects: 5 },
  premium: { maxMembers: Infinity, maxProjects: Infinity },
}

export const isPlan = (value: unknown): value is Plan => value === 'free' || value === 'premium'

export function canAddMember(plan: Plan, currentMembers: number): boolean {
  return currentMembers < PLAN_LIMITS[plan].maxMembers
}

export function canAddProject(plan: Plan, currentProjects: number): boolean {
  return currentProjects < PLAN_LIMITS[plan].maxProjects
}
