// modules/courses/services/totalPlanService.js
//
// Course-level ("total fee") installment plans.
// A plan stored on Course.installment_plans is applied to the WHOLE course fee:
// every installment amount is split across the fee components, so the student
// pays plan.installment_amounts[i] in total for installment i.
//   - splittable components: split proportionally to their one_time_amount
//   - single components    : charged once, in full, on installment 1
const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

function createError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

// Plan chosen on the admission form (Student.chosen_installment_plan_id)
function findCoursePlan(course, planId) {
  if (!course || !planId) return null;
  return (
    (course.installment_plans || []).find((p) => String(p._id) === String(planId)) || null
  );
}

// component.payment_rule overrides the category default. Needs fee_category_id
// populated with default_payment_rule; otherwise falls back to 'splittable'.
function resolveRule(component) {
  return (
    component.payment_rule ||
    (component.fee_category_id && component.fee_category_id.default_payment_rule) ||
    'splittable'
  );
}

// Proportional split of `amount` over `weights`; the last item takes the remainder
// so the parts always add up to `amount` exactly.
function splitProportionally(amount, weights) {
  const totalWeight = weights.reduce((s, w) => s + w, 0);
  const parts = [];
  let allocated = 0;
  weights.forEach((w, i) => {
    const part =
      i === weights.length - 1
        ? round2(amount - allocated)
        : round2((amount * w) / (totalWeight || 1));
    allocated = round2(allocated + part);
    parts.push(part);
  });
  return parts;
}

/**
 * Build StudentFee rows for a course-level plan.
 *
 * rowStyle 'first_row' : original_amount / concession on the first installment row
 *                        of each component (admission conversion + direct admission).
 * rowStyle 'per_row'   : original_amount / concession on every row (ledger generation).
 */
function buildTotalPlanFeeRows({
  studentId,
  courseId,
  components,
  plan,
  concession = null,
  computeConcession = null,
  rowStyle = 'first_row',
  startDate = new Date(),
}) {
  const amounts = (plan.installment_amounts || []).map(Number);
  if (
    !amounts.length ||
    amounts.length !== Number(plan.number_of_installments) ||
    amounts.some((a) => !Number.isFinite(a) || a < 0)
  ) {
    throw createError(400, `Invalid installment configuration for plan: ${plan.plan_name}`);
  }
  if (Math.abs(amounts.reduce((s, a) => s + a, 0) - Number(plan.total_amount)) > 0.01) {
    throw createError(400, `Installment amounts do not match the total for plan: ${plan.plan_name}`);
  }

  const splittable = components.filter((c) => resolveRule(c) === 'splittable');
  const singles = components.filter((c) => resolveRule(c) === 'single');
  const weights = splittable.map((c) => Number(c.one_time_amount) || 0);

  if (!splittable.length || weights.reduce((s, w) => s + w, 0) <= 0) {
    throw createError(400, 'This course has no splittable fee to apply an installment plan on.');
  }

  const conc = (base, comp) =>
    computeConcession && concession ? round2(computeConcession(base, concession, comp._id)) : 0;

  const dueDateFor = (i) => {
    const days = Number(plan.due_days_from_start?.[i] ?? i * 30);
    const d = new Date(startDate);
    d.setDate(d.getDate() + days);
    return d;
  };

  const makeRows = (comp, grossParts, dueDates, totalInstallments) => {
    const grossTotal = round2(grossParts.reduce((s, g) => s + g, 0));
    const compConc = conc(grossTotal, comp);
    const concParts = splitProportionally(compConc, grossParts);

    return grossParts.map((gross, i) => {
      const first = rowStyle === 'first_row';
      const rowConc = first ? (i === 0 ? compConc : 0) : concParts[i];
      return {
        student_id: studentId,
        course_id: courseId,
        fee_component_id: comp._id,
        fee_name: comp.name,
        original_amount: first ? (i === 0 ? grossTotal : 0) : gross,
        concession_id: rowConc > 0 ? concession._id : null,
        concession_amount: rowConc,
        concession_reason: rowConc > 0 ? concession.name : null,
        // amount_due is always the net of THIS installment
        amount_due: round2(gross - concParts[i]),
        amount_paid: 0,
        installment_number: i + 1,
        total_installments: totalInstallments,
        due_date: dueDates[i],
        required_for_exam: comp.required_for_exam,
        status: 'pending',
      };
    });
  };

  // shares[componentIndex][installmentIndex]
  const shares = splittable.map(() => []);
  amounts.forEach((amount, i) => {
    splitProportionally(amount, weights).forEach((part, ci) => {
      shares[ci][i] = part;
    });
  });

  const dueDates = amounts.map((_, i) => dueDateFor(i));
  const rows = [];

  splittable.forEach((comp, ci) => {
    rows.push(...makeRows(comp, shares[ci], dueDates, amounts.length));
  });

  singles.forEach((comp) => {
    rows.push(...makeRows(comp, [round2(Number(comp.one_time_amount))], [dueDateFor(0)], 1));
  });

  return rows;
}

module.exports = { findCoursePlan, resolveRule, buildTotalPlanFeeRows };