const Joi = require('joi');

const objectId = Joi.string().hex().length(24);

const updateDocumentStatusSchema = Joi.object({
  status: Joi.string()
    .valid('received', 'verified', 'rejected')
    .required(),

  remarks: Joi.alternatives()
    .try(
      Joi.string().trim().max(1000).allow('', null),
      Joi.object({
        remarks: Joi.string().trim().max(1000).allow('', null),
        name: Joi.string().trim().max(100).allow('', null),
      })
    )
    .optional(),

  // Optional: can be passed directly (existing frontend shape)
  received_by_name: Joi.string().trim().max(100).allow('', null).optional(),
  verified_by_name: Joi.string().trim().max(100).allow('', null).optional(),

  // Optional: preferred — pass the selected user's _id from the dropdown
  received_by_id: objectId.optional(),
  verified_by_id: objectId.optional(),
}).unknown(false);

module.exports = {
  updateDocumentStatusSchema,
};