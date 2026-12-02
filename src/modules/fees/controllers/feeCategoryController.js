const FeeCategory = require('../models/FeeCategory');

exports.list = async (req, res, next) => {
  try {
    const rows = await FeeCategory.find({ status: 'active' }).sort({ name: 1 });
    res.json({ success: true, data: rows });
  } catch (e) { next(e); }
};

exports.create = async (req, res, next) => {
  try {
    const { name, code, description, default_payment_rule, is_eligibility_gate } = req.body;
    if (!name || !code) {
      return res.status(400).json({ success: false, message: 'name and code are required.' });
    }
    const row = await FeeCategory.create({
      name, code, description,
      default_payment_rule: default_payment_rule || 'splittable',
      is_eligibility_gate: !!is_eligibility_gate,
      created_by: req.user.id,
    });
    res.status(201).json({ success: true, data: row });
  } catch (e) { next(e); }
};

exports.update = async (req, res, next) => {
  try {
    const row = await FeeCategory.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!row) return res.status(404).json({ success: false, message: 'Category not found.' });
    res.json({ success: true, data: row });
  } catch (e) { next(e); }
};

exports.remove = async (req, res, next) => {
  try {
    await FeeCategory.findByIdAndUpdate(req.params.id, { status: 'inactive' });
    res.json({ success: true });
  } catch (e) { next(e); }
};