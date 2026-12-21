// // utils/ownershipFilter.js

// /**
//  * Builds a MongoDB filter based on user role and ownership.
//  * - Faculty: filter.{ownerField} = user.id
//  * - Super Admin / Office Staff: No filter (see all), but can filter by owner if passed in query.
//  * 
//  * @param {Object} user - req.user
//  * @param {String} ownerField - 'faculty_id' or 'created_by'
//  * @param {Object} query - req.query
//  * @returns {Object} MongoDB filter object
//  */
// function buildOwnershipFilter(user, ownerField = 'faculty_id', query = {}) {
//   const filter = {};

//   if (!user) return filter;

//   // Super Admin / Office Staff → see everything
//   if (user.role === 'super_admin' || user.role === 'office_staff') {
//     if (query[ownerField]) {
//       filter[ownerField] = query[ownerField];
//     }
//     return filter;
//   }

//   // Faculty → only their own records
//   if (user.role === 'faculty') {
//     filter[ownerField] = user.id;
//     return filter;
//   }

//   // Other roles (student) → no access by default
//   throw {
//     statusCode: 403,
//     message: 'You are not authorized to access this resource.',
//   };
// }

// module.exports = { buildOwnershipFilter };
// utils/ownershipFilter.js

/**
 * Builds a MongoDB filter based on user role, permissions and ownership.
 *
 * Order of rules:
 *  1. super_admin / office_staff / '*'  -> see everything (can narrow by query[ownerField])
 *  2. faculty                           -> only their own records (query[ownerField] is ignored)
 *  3. any other user who holds `viewAllPermission` (user-level custom permission or a
 *     custom role) -> see everything (can narrow by query[ownerField])
 *  4. anyone else                       -> 403
 *
 * Existing callers keep working unchanged: if `viewAllPermission` is not passed,
 * rule 3 is skipped and behaviour is exactly as before.
 *
 * @param {Object} user               req.user = { id, role, permissions }
 * @param {String} ownerField         'faculty_id' or 'created_by'
 * @param {Object} query              req.query
 * @param {String} [viewAllPermission] permission code that grants "see all",
 *                                    e.g. 'course_master.faculty_assignments.view'
 * @returns {Object} MongoDB filter object
 */
function buildOwnershipFilter(user, ownerField = 'faculty_id', query = {}, viewAllPermission = null) {
  const filter = {};

  if (!user) return filter;

  const perms = Array.isArray(user.permissions) ? user.permissions : [];

  const narrowByQuery = () => {
    if (query && query[ownerField]) filter[ownerField] = query[ownerField];
    return filter;
  };

  // 1. Full-access roles
  if (user.role === 'super_admin' || user.role === 'office_staff' || perms.includes('*')) {
    return narrowByQuery();
  }

  // 2. Faculty -> only their own records
  if (user.role === 'faculty') {
    filter[ownerField] = user.id;
    return filter;
  }

  // 3. Anyone else holding the "see all" permission (custom role / user-level override)
  if (viewAllPermission && perms.includes(viewAllPermission)) {
    return narrowByQuery();
  }

  // 4. No access
  throw {
    statusCode: 403,
    message: 'You are not authorized to access this resource.',
  };
}

module.exports = { buildOwnershipFilter };