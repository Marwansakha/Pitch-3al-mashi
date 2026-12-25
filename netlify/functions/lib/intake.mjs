export const INTAKE_LIMITS = {
  ageMin: 16,
  ageMax: 99,
  employeesMin: 0,
  employeesMax: 10000,
  jobMin: 2,
  jobMax: 120,
  textMin: 8,
  textMax: 800
};

function clip(value, max) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
}

function clipMultiline(value, max) {
  return String(value || "").replace(/\r\n/g, "\n").replace(/[ \t]+\n/g, "\n").trim().slice(0, max);
}

function asInt(value) {
  if (typeof value === "number" && Number.isInteger(value)) return value;
  const raw = String(value == null ? "" : value).trim();
  if (!/^-?\d+$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isInteger(n) ? n : null;
}

export function validIntentId(id) {
  return /^[a-zA-Z0-9_-]{8,128}$/.test(String(id || "").trim());
}

export function parseIntake(input) {
  const src = input && typeof input === "object" ? input : {};
  const age = asInt(src.age);
  const employees = asInt(src.employees);
  const job = clip(src.job, INTAKE_LIMITS.jobMax);
  const useCase = clipMultiline(src.useCase, INTAKE_LIMITS.textMax);
  const goal = clipMultiline(src.goal, INTAKE_LIMITS.textMax);
  const errors = {};

  if (age == null || age < INTAKE_LIMITS.ageMin || age > INTAKE_LIMITS.ageMax) errors.age = "age";
  if (!job || job.length < INTAKE_LIMITS.jobMin) errors.job = "job";
  if (employees == null || employees < INTAKE_LIMITS.employeesMin || employees > INTAKE_LIMITS.employeesMax) {
    errors.employees = "employees";
  }
  if (!useCase || useCase.length < INTAKE_LIMITS.textMin) errors.useCase = "useCase";
  if (!goal || goal.length < INTAKE_LIMITS.textMin) errors.goal = "goal";

  if (Object.keys(errors).length) return { ok: false, errors };

  return {
    ok: true,
    intake: {
      age,
      job,
      employees,
      useCase,
      goal
    }
  };
}

export function publicIntake(intake) {
  if (!intake || typeof intake !== "object") return null;
  if (!intake.submittedAt) return null;
  return {
    age: intake.age ?? null,
    job: intake.job || "",
    employees: intake.employees ?? null,
    useCase: intake.useCase || "",
    goal: intake.goal || "",
    submittedAt: intake.submittedAt
  };
}

export function intakeSubmitted(order) {
  return Boolean(order && order.intake && order.intake.submittedAt);
}
