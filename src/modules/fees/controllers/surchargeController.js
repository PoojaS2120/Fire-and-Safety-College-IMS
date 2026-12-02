const InstallmentSurcharge = require('../models/InstallmentSurcharge');

exports.list = async (req, res, next) => {
  try {
    const rows = await InstallmentSurcharge.find().sort({ number_of_installments: 1 });
    res.json({ success: true, data: rows });
  } catch (e) { next(e); }
};

exports.upsert = async (req, res, next) => {
  try {
    const { number_of_installments, type, amount } = req.body;
    if (!number_of_installments || amount === undefined) {
      return res.status(400).json({
        success: false,
        message: 'number_of_installments and amount are required.',
      });
    }
    const row = await InstallmentSurcharge.findOneAndUpdate(
      { number_of_installments },
      {
        number_of_installments,
        type: type || 'flat',
        amount,
        status: 'active',
        created_by: req.user.id,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.json({ success: true, data: row });
  } catch (e) { next(e); }
};

exports.remove = async (req, res, next) => {
  try {
    await InstallmentSurcharge.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (e) { next(e); }
};