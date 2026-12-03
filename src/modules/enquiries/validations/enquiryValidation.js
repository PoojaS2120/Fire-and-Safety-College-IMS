
// const Joi = require('joi');

// const phonePattern = /^[0-9+\-\s()]{7,15}$/;

// const referralOptions = [
//   'friends',
//   'sahyadri',
//   'cable_tv',
//   'our_representative',
//   'newspaper',
//   'internet',
// ];

// const pinSchema = Joi.string()
//   .pattern(/^[0-9]{6}$/)
//   .allow('', null);

// const aadhaarSchema = Joi.string()
//   .trim()
//   .pattern(/^[0-9]{12}$/)
//   .messages({
//     'string.pattern.base': 'Aadhaar number must contain exactly 12 digits.',
//     'string.empty': 'Aadhaar number is required.',
//   });

// const addressSchema = Joi.object({
//   address: Joi.string().trim().max(1000).allow('', null),
//   pin: pinSchema,
// }).unknown(false);

// const academicQualificationSchema = Joi.object({
//   level: Joi.string()
//     .trim()
//     .lowercase()
//     .valid('10th', '12th_iti', 'diploma_degree', 'other')
//     .default('10th'),

//   examination_passed: Joi.string().trim().max(150).allow(''),

//   school_college: Joi.string().trim().max(200).allow(''),

//   year_of_passing: Joi.number()
//     .integer()
//     .min(1900)
//     .max(2100)
//     .allow(null),

//   board_university: Joi.string().trim().max(200).allow(''),

//   seat_no: Joi.string().trim().max(50).allow(''),

//   marks_out_of: Joi.number().min(0).allow(null),

//   marks_obtained: Joi.number().min(0).allow(null),

//   percentage: Joi.number().min(0).max(100).allow(null),
// }).unknown(false);

// const enquiryFields = {
//   name: Joi.string().trim().min(2).max(150),

//   fathers_name: Joi.string().trim().max(150).allow('', null),
//   mothers_name: Joi.string().trim().max(150).allow('', null),
//   religion: Joi.string().trim().max(100).allow('', null),
//   caste: Joi.string().trim().max(100).allow('', null),
//   category: Joi.string().trim().max(100).allow('', null),

//   date_of_birth: Joi.date().iso().less('now').allow('', null),
//   dob: Joi.date().iso().less('now').allow('', null),

//   qualification: Joi.string().trim().max(150).allow('', null),

//   academic_qualification: Joi.array()
//     .items(academicQualificationSchema)
//     .max(10)
//     .optional(),

//   height_cm: Joi.number().min(0).allow(null),
//   weight_kg: Joi.number().min(0).allow(null),
//   chest_cm: Joi.number().min(0).allow(null),

//   course_interest_id: Joi.string().hex().length(24).allow('', null),

//   phone_tel: Joi.string().trim().pattern(phonePattern).allow('', null),
//   mobile: Joi.string().trim().pattern(phonePattern).allow('', null),
//   home_mobile_no: Joi.string().trim().pattern(phonePattern).allow('', null),
//   phone: Joi.string().trim().pattern(phonePattern).allow('', null),

//   email: Joi.string().trim().email().max(200).allow('', null),
//   address: Joi.string().trim().max(1000).allow('', null),

//   postal_address: addressSchema,
//   permanent_address: addressSchema,

//   work_experience: Joi.string().trim().max(2000).allow('', null),

//   how_did_you_know: Joi.alternatives()
//     .try(
//       Joi.array()
//         .items(Joi.string().valid(...referralOptions))
//         .unique()
//         .max(6),
//       Joi.string().valid(...referralOptions)
//     )
//     .custom((value) => (Array.isArray(value) ? value : [value])),

//   other: Joi.string().trim().max(1000).allow('', null),
//   suggestion: Joi.string().trim().max(2000).allow('', null),
//   friend_name: Joi.string().trim().max(150).allow('', null),
//   friend_phone: Joi.string().trim().pattern(phonePattern).allow('', null),
//   remark: Joi.string().trim().max(2000).allow('', null),
  

//   source: Joi.string().valid(
//     'walk-in',
//     'phone',
//     'social media',
//     'website',
//     'referral',
//     'other'
//   ),

//   notes: Joi.string().trim().max(2000).allow('', null),
// };

// exports.createEnquirySchema = Joi.object({
//   ...enquiryFields,
//   name: enquiryFields.name.required(),
// }).unknown(false);

// exports.updateEnquirySchema = Joi.object(enquiryFields)
//   .min(1)
//   .unknown(false);

// exports.updateEnquiryStatusSchema = Joi.object({
//   status: Joi.string()
//     .valid(
//       'new',
//       'interested',
//       'not_interested',
//       'follow_up'
//     )
//     .required(),
// }).unknown(false);

// // ==========================================
// // CONVERT ENQUIRY TO ADMISSION VALIDATION
// // ==========================================

// exports.convertEnquirySchema = Joi.object({
//   // Basic student details
//   admission_type: Joi.string().valid('new').default('new'),
//   dob: Joi.date().iso().less('now').optional(),
//   date_of_birth: Joi.date().iso().less('now').optional(),

//   qualification: Joi.string().trim().min(2).max(150).required(),
//   address: Joi.string().trim().min(1).max(1000).required(),
//   email: Joi.string().trim().email().max(200).allow('', null).optional(),
//   phone: Joi.string().trim().pattern(phonePattern).allow('', null).optional(),
//   full_name: Joi.string().trim().min(2).max(150).optional(),
//   guardian_name: Joi.string().trim().max(150).allow('', null).optional(),
//   guardian_phone: Joi.string().trim().pattern(phonePattern).allow('', null).optional(),

//   fathers_name: Joi.string().trim().max(150).allow('', null),
//   mothers_name: Joi.string().trim().max(150).allow('', null),
//   religion: Joi.string().trim().max(100).allow('', null),
//   caste: Joi.string().trim().max(100).allow('', null),
//   category: Joi.string().trim().max(100).allow('', null),

//   aadhaar_number: aadhaarSchema.optional(),

//   academic_qualification: Joi.array().items(academicQualificationSchema).max(10).optional(),

//   course_id: Joi.string().hex().length(24).optional(),

//   contact_no: Joi.string().trim().pattern(phonePattern).allow('', null),
//   mobile_no: Joi.string().trim().pattern(phonePattern).allow('', null),
//   home_mobile_no: Joi.string().trim().pattern(phonePattern).allow('', null),

//   // PAYMENT PLAN FIELDS
//   payment_plan: Joi.string().valid('one_time', 'installments').default('one_time'),
//   chosen_installment_plan_id: Joi.string().hex().length(24).allow('', null).optional(),

//   // CONCESSION FIELDS
//   concession_applicable: Joi.string().valid('yes', 'no').default('no'),
//   concession_id: Joi.string().hex().length(24).allow('', null).optional(),
//   concession_type: Joi.string().valid('old_student', 'group_student', '').allow(null).optional(),
//   concession_min_students: Joi.number().min(0).default(0),

//   // 🚨 FIX: ADDED group_student_ids HERE
//   group_enquiry_ids: Joi.array().items(Joi.string().hex().length(24)).default([]),
//   group_student_ids: Joi.array().items(Joi.string().hex().length(24)).default([]),

//   // NESTED ADMISSION FORM
//   admission_form: Joi.object({
//     course_id: Joi.string().hex().length(24).optional(),
//     fathers_name: Joi.string().trim().max(150).allow('', null),
//     mothers_name: Joi.string().trim().max(150).allow('', null),
//     religion: Joi.string().trim().max(100).allow('', null),
//     caste: Joi.string().trim().max(100).allow('', null),
//     category: Joi.string().trim().max(100).allow('', null),
//     aadhaar_number: aadhaarSchema.optional(),
//     postal_address: addressSchema.optional(),
//     permanent_address: addressSchema.optional(),
//     contact_details: Joi.object({
//       contact_no: Joi.string().trim().pattern(phonePattern).allow('', null),
//       mobile_no: Joi.string().trim().pattern(phonePattern).allow('', null),
//       home_mobile_no: Joi.string().trim().pattern(phonePattern).allow('', null),
//     }).unknown(false).optional(),
//     academic_qualification: Joi.array().items(academicQualificationSchema).max(10).optional(),
//     physical_details: Joi.object({
//       blood_group: Joi.string().trim().max(10).allow('', null),
//       chest: Joi.string().trim().max(20).allow('', null),
//       height: Joi.string().trim().max(20).allow('', null),
//       weight: Joi.string().trim().max(20).allow('', null),
//       participation: Joi.object({
//         ncc: Joi.boolean(),
//         nss: Joi.boolean(),
//         scout_guide: Joi.boolean(),
//       }).unknown(false).optional(),
//     }).unknown(false).optional(),
//     images: Joi.object({
//       student_photo: Joi.object({
//         file_name: Joi.string().allow('', null),
//         file_path: Joi.string().allow('', null),
//         mime_type: Joi.string().valid('image/jpeg', 'image/png', 'image/webp').allow(null),
//         size_bytes: Joi.number().integer().min(1),
//         uploaded_at: Joi.date().allow(null),
//       }).allow(null).optional(),
//       student_signature: Joi.object({
//         file_name: Joi.string().allow('', null),
//         file_path: Joi.string().allow('', null),
//         mime_type: Joi.string().valid('image/jpeg', 'image/png', 'image/webp').allow(null),
//         size_bytes: Joi.number().integer().min(1),
//         uploaded_at: Joi.date().allow(null),
//       }).allow(null).optional(),
//       parent_signature: Joi.object({
//         file_name: Joi.string().allow('', null),
//         file_path: Joi.string().allow('', null),
//         mime_type: Joi.string().valid('image/jpeg', 'image/png', 'image/webp').allow(null),
//         size_bytes: Joi.number().integer().min(1),
//         uploaded_at: Joi.date().allow(null),
//       }).allow(null).optional(),
//     }).unknown(false).optional(),
//     declaration: Joi.object({
//       place: Joi.string().trim().max(150).allow('', null),
//       date: Joi.date().allow(null),
//     }).unknown(false).optional(),
//     office_use: Joi.object({
//       required_documents: Joi.object({
//         passport_photographs: Joi.boolean(),
//         final_year_marksheet: Joi.boolean(),
//         degree_certificate: Joi.boolean(),
//         leaving_certificate: Joi.boolean(),
//         experience_or_deputation_letter: Joi.boolean(),
//         domicile_certificate: Joi.boolean(),
//         gap_certificate: Joi.boolean(),
//         caste_certificate: Joi.boolean(),
//         caste_validity_certificate: Joi.boolean(),
//         non_creamy_layer_certificate: Joi.boolean(),
//         ssc_marksheet_certificate: Joi.boolean(),
//         hsc_marksheet_certificate: Joi.boolean(),
//       }).unknown(false).optional(),
//       admission_decision: Joi.string().valid('pending', 'granted', 'rejected').optional(),
//     }).unknown(false).optional(),
//   }).unknown(false).optional(),

// }).unknown(false)
// .custom((value, helpers) => {
//   // Ensure at least one date field is provided
//   if (!value.dob && !value.date_of_birth) {
//     return helpers.message('dob or date_of_birth is required.');
//   }

//   // Aadhaar is mandatory for admission conversion
//   const aadhaarNumber = value.aadhaar_number || value.admission_form?.aadhaar_number;
//   if (!aadhaarNumber) {
//     return helpers.message('Aadhaar number is required for admission conversion.');
//   }

//   // Installment plan ID is required for installment payment
//   if (value.payment_plan === 'installments' && !value.chosen_installment_plan_id) {
//     return helpers.message('Please select an installment plan.');
//   }

//   // Concession ID is required when concession is applicable
//   if (value.concession_applicable === 'yes' && !value.concession_id) {
//     return helpers.message('Please select a concession.');
//   }

//   // 🚨 FIX: Group concession validation counts BOTH enquiries and students
//   if (value.concession_applicable === 'yes' && value.concession_type === 'group_student') {
//     const enqCount = (value.group_enquiry_ids || []).length;
//     const stuCount = (value.group_student_ids || []).length;
//     const totalSelected = enqCount + stuCount + 1; // +1 for the current applicant
    
//     const minRequired = Number(value.concession_min_students || 0);

//     if (totalSelected < minRequired) {
//       return helpers.message(
//         `Group concession requires at least ${minRequired} students. You have selected ${totalSelected}.`
//       );
//     }
//   }

//   return value;
// });

// // Public enquiry schema: exclude internal management fields
// exports.publicCreateEnquirySchema = exports.createEnquirySchema.fork(
//   ['source', 'notes'],
//   (schema) => schema.forbidden()
// );



const Joi = require('joi');

const phonePattern = /^[0-9+\-\s()]{7,15}$/;

const referralOptions = [
  'friends',
  'sahyadri',
  'cable_tv',
  'our_representative',
  'newspaper',
  'internet',
];

const pinSchema = Joi.string()
  .pattern(/^[0-9]{6}$/)
  .allow('', null);

const aadhaarSchema = Joi.string()
  .trim()
  .pattern(/^[0-9]{12}$/)
  .messages({
    'string.pattern.base': 'Aadhaar number must contain exactly 12 digits.',
    'string.empty': 'Aadhaar number is required.',
  });

const addressSchema = Joi.object({
  address: Joi.string().trim().max(1000).allow('', null),
  pin: pinSchema,
}).unknown(false);

const academicQualificationSchema = Joi.object({
  level: Joi.string()
    .trim()
    .lowercase()
    .valid('10th', '12th_iti', 'diploma_degree', 'other')
    .default('10th'),

  examination_passed: Joi.string().trim().max(150).allow(''),

  school_college: Joi.string().trim().max(200).allow(''),

  year_of_passing: Joi.number()
    .integer()
    .min(1900)
    .max(2100)
    .allow(null),

  board_university: Joi.string().trim().max(200).allow(''),

  seat_no: Joi.string().trim().max(50).allow(''),

  marks_out_of: Joi.number().min(0).allow(null),

  marks_obtained: Joi.number().min(0).allow(null),

  percentage: Joi.number().min(0).max(100).allow(null),
}).unknown(false);

const enquiryFields = {
  name: Joi.string().trim().min(2).max(150),

  fathers_name: Joi.string().trim().max(150).allow('', null),
  mothers_name: Joi.string().trim().max(150).allow('', null),
  religion: Joi.string().trim().max(100).allow('', null),
  caste: Joi.string().trim().max(100).allow('', null),
  category: Joi.string().trim().max(100).allow('', null),

  date_of_birth: Joi.date().iso().less('now').allow('', null),
  dob: Joi.date().iso().less('now').allow('', null),

  qualification: Joi.string().trim().max(150).allow('', null),

  academic_qualification: Joi.array()
    .items(academicQualificationSchema)
    .max(10)
    .optional(),

  height_cm: Joi.number().min(0).allow(null),
  weight_kg: Joi.number().min(0).allow(null),
  chest_cm: Joi.number().min(0).allow(null),

  course_interest_id: Joi.string().hex().length(24).allow('', null),

  phone_tel: Joi.string().trim().pattern(phonePattern).allow('', null),
  mobile: Joi.string().trim().pattern(phonePattern).allow('', null),
  home_mobile_no: Joi.string().trim().pattern(phonePattern).allow('', null),
  phone: Joi.string().trim().pattern(phonePattern).allow('', null),

  email: Joi.string().trim().email().max(200).allow('', null),
  address: Joi.string().trim().max(1000).allow('', null),

  postal_address: addressSchema,
  permanent_address: addressSchema,

  work_experience: Joi.string().trim().max(2000).allow('', null),

  how_did_you_know: Joi.alternatives()
    .try(
      Joi.array()
        .items(Joi.string().valid(...referralOptions))
        .unique()
        .max(6),
      Joi.string().valid(...referralOptions)
    )
    .custom((value) => (Array.isArray(value) ? value : [value])),

  other: Joi.string().trim().max(1000).allow('', null),
  suggestion: Joi.string().trim().max(2000).allow('', null),
  friend_name: Joi.string().trim().max(150).allow('', null),
  friend_phone: Joi.string().trim().pattern(phonePattern).allow('', null),
  remark: Joi.string().trim().max(2000).allow('', null),

  source: Joi.string().valid(
    'walk-in',
    'phone',
    'social media',
    'website',
    'referral',
    'other'
  ),

  notes: Joi.string().trim().max(2000).allow('', null),
};

exports.createEnquirySchema = Joi.object({
  ...enquiryFields,
  name: enquiryFields.name.required(),
}).unknown(false);

exports.updateEnquirySchema = Joi.object(enquiryFields)
  .min(1)
  .unknown(false);

exports.updateEnquiryStatusSchema = Joi.object({
  status: Joi.string()
    .valid(
      'new',
      'interested',
      'not_interested',
      'follow_up'
    )
    .required(),
}).unknown(false);

// ==========================================
// CONVERT ENQUIRY TO ADMISSION VALIDATION
// ==========================================

exports.convertEnquirySchema = Joi.object({
  // Basic student details
  admission_type: Joi.string().valid('new').default('new'),
  dob: Joi.date().iso().less('now').optional(),
  date_of_birth: Joi.date().iso().less('now').optional(),

  qualification: Joi.string().trim().min(2).max(150).required(),
  address: Joi.string().trim().min(1).max(1000).required(),
  email: Joi.string().trim().email().max(200).allow('', null).optional(),
  phone: Joi.string().trim().pattern(phonePattern).allow('', null).optional(),
  full_name: Joi.string().trim().min(2).max(150).optional(),
  guardian_name: Joi.string().trim().max(150).allow('', null).optional(),
  guardian_phone: Joi.string().trim().pattern(phonePattern).allow('', null).optional(),

  fathers_name: Joi.string().trim().max(150).allow('', null),
  mothers_name: Joi.string().trim().max(150).allow('', null),
  religion: Joi.string().trim().max(100).allow('', null),
  caste: Joi.string().trim().max(100).allow('', null),
  category: Joi.string().trim().max(100).allow('', null),

  aadhaar_number: aadhaarSchema.optional(),

  academic_qualification: Joi.array()
    .items(academicQualificationSchema)
    .max(10)
    .optional(),

  course_id: Joi.string().hex().length(24).optional(),

  contact_no: Joi.string().trim().pattern(phonePattern).allow('', null),
  mobile_no: Joi.string().trim().pattern(phonePattern).allow('', null),
  home_mobile_no: Joi.string().trim().pattern(phonePattern).allow('', null),

  // PAYMENT PLAN FIELDS
  payment_plan: Joi.string().valid('one_time', 'installments').default('one_time'),
  chosen_installment_plan_id: Joi.string().hex().length(24).allow('', null).optional(),

  // CONCESSION FIELDS
  concession_applicable: Joi.string().valid('yes', 'no').default('no'),
  concession_id: Joi.string().hex().length(24).allow('', null).optional(),
  concession_type: Joi.string().valid('old_student', 'group_student', '').allow(null).optional(),
  concession_min_students: Joi.number().min(0).default(0),

  group_enquiry_ids: Joi.array()
    .items(Joi.string().hex().length(24))
    .default([]),

  group_student_ids: Joi.array()
    .items(Joi.string().hex().length(24))
    .default([]),

  // NESTED ADMISSION FORM
  admission_form: Joi.object({
    course_id: Joi.string().hex().length(24).optional(),
    fathers_name: Joi.string().trim().max(150).allow('', null),
    mothers_name: Joi.string().trim().max(150).allow('', null),
    religion: Joi.string().trim().max(100).allow('', null),
    caste: Joi.string().trim().max(100).allow('', null),
    category: Joi.string().trim().max(100).allow('', null),
    aadhaar_number: aadhaarSchema.optional(),
    postal_address: addressSchema.optional(),
    permanent_address: addressSchema.optional(),

    contact_details: Joi.object({
      contact_no: Joi.string().trim().pattern(phonePattern).allow('', null),
      mobile_no: Joi.string().trim().pattern(phonePattern).allow('', null),
      home_mobile_no: Joi.string().trim().pattern(phonePattern).allow('', null),
    }).unknown(false).optional(),

    academic_qualification: Joi.array()
      .items(academicQualificationSchema)
      .max(10)
      .optional(),

    physical_details: Joi.object({
      blood_group: Joi.string().trim().max(10).allow('', null),
      chest: Joi.string().trim().max(20).allow('', null),
      height: Joi.string().trim().max(20).allow('', null),
      weight: Joi.string().trim().max(20).allow('', null),

      participation: Joi.object({
        ncc: Joi.boolean(),
        nss: Joi.boolean(),
        scout_guide: Joi.boolean(),
      }).unknown(false).optional(),
    }).unknown(false).optional(),

    images: Joi.object({
      student_photo: Joi.object({
        file_name: Joi.string().allow('', null),
        file_path: Joi.string().allow('', null),
        mime_type: Joi.string()
          .valid('image/jpeg', 'image/png', 'image/webp')
          .allow(null),
        size_bytes: Joi.number().integer().min(1),
        uploaded_at: Joi.date().allow(null),
      }).allow(null).optional(),

      student_signature: Joi.object({
        file_name: Joi.string().allow('', null),
        file_path: Joi.string().allow('', null),
        mime_type: Joi.string()
          .valid('image/jpeg', 'image/png', 'image/webp')
          .allow(null),
        size_bytes: Joi.number().integer().min(1),
        uploaded_at: Joi.date().allow(null),
      }).allow(null).optional(),

      parent_signature: Joi.object({
        file_name: Joi.string().allow('', null),
        file_path: Joi.string().allow('', null),
        mime_type: Joi.string()
          .valid('image/jpeg', 'image/png', 'image/webp')
          .allow(null),
        size_bytes: Joi.number().integer().min(1),
        uploaded_at: Joi.date().allow(null),
      }).allow(null).optional(),
    }).unknown(false).optional(),

    declaration: Joi.object({
      place: Joi.string().trim().max(150).allow('', null),
      date: Joi.date().allow(null),
    }).unknown(false).optional(),

    office_use: Joi.object({
      required_documents: Joi.object({
        passport_photographs: Joi.boolean(),
        final_year_marksheet: Joi.boolean(),
        degree_certificate: Joi.boolean(),
        leaving_certificate: Joi.boolean(),
        experience_or_deputation_letter: Joi.boolean(),
        domicile_certificate: Joi.boolean(),
        gap_certificate: Joi.boolean(),
        caste_certificate: Joi.boolean(),
        caste_validity_certificate: Joi.boolean(),
        non_creamy_layer_certificate: Joi.boolean(),
        ssc_marksheet_certificate: Joi.boolean(),
        hsc_marksheet_certificate: Joi.boolean(),
      }).unknown(false).optional(),

      admission_decision: Joi.string()
        .valid('pending', 'granted', 'rejected')
        .optional(),
    }).unknown(false).optional(),
  }).unknown(false).optional(),

}).unknown(false)
.custom((value, helpers) => {
  // Ensure at least one date field is provided
  if (!value.dob && !value.date_of_birth) {
    return helpers.message('dob or date_of_birth is required.');
  }

  // Aadhaar is mandatory for admission conversion
  const aadhaarNumber =
    value.aadhaar_number || value.admission_form?.aadhaar_number;

  if (!aadhaarNumber) {
    return helpers.message('Aadhaar number is required for admission conversion.');
  }

  // Installment plan ID is required for installment payment
  if (
    value.payment_plan === 'installments' &&
    !value.chosen_installment_plan_id
  ) {
    return helpers.message('Please select an installment plan.');
  }

  // Concession ID is required when concession is applicable
  if (
    value.concession_applicable === 'yes' &&
    !value.concession_id
  ) {
    return helpers.message('Please select a concession.');
  }

  // Group minimum-member validation is handled by the backend
  // using the complete group data stored in the database.

  return value;
});

// Public enquiry schema: exclude internal management fields
exports.publicCreateEnquirySchema = exports.createEnquirySchema.fork(
  ['source', 'notes'],
  (schema) => schema.forbidden()
);
