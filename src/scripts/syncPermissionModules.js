
// // scripts/syncPermissionModules.js
// require('dotenv').config();
// const mongoose = require('mongoose');
// const Permission = require('../models/Permission');
// const Role = require('../models/Role');


// // scripts/syncPermissionModules.js
// require('dotenv').config();
// const mongoose = require('mongoose');
// const Permission = require('../modules/rbac/models/Permission');
// const Role = require('../modules/rbac/models/Role');

// const { modules, systemRoles, code } = require('../config/permissionCatalog');

// const TARGET_MODULES = ['FEE CATEGORY', 'STUDY MATERIAL'];

// // same flatten logic as seedRBAC, scoped to target modules
// function flatten(moduleKeys) {
//   const out = [];
//   for (const m of modules) {
//     if (!moduleKeys.includes(m.key.toUpperCase())) continue;
//     const module = m.key.toUpperCase();
//     for (const a of m.actions) {
//       out.push({ code: code(module, m.page, a), module, page: m.page,
//         tab: null, action: a.toUpperCase(), category: m.category });
//     }
//     for (const t of m.tabs || []) {
//       for (const a of t.actions || m.actions) {
//         out.push({ code: code(module, m.page, t.name, a), module, page: m.page,
//           tab: t.name, action: a.toUpperCase(), category: m.category });
//       }
//     }
//   }
//   return out;
// }

// function resolveGrants(grants, all, moduleKeys) {
//   const ids = new Set();
//   for (const g of grants) {
//     if (!moduleKeys.includes(g.module.toUpperCase())) continue;
//     for (const p of all) {
//       if (p.module !== g.module.toUpperCase()) continue;
//       if (g.pages && !g.pages.includes(p.page)) continue;
//       if (g.actions && !g.actions.includes(p.action)) continue;
//       ids.add(String(p._id));
//     }
//   }
//   return [...ids];
// }

// function buildTree(perms) {
//   const tree = {};
//   for (const p of perms) {
//     if (p.is_legacy || !p.page) continue;
//     const mod = (tree[p.module] ||= { category: p.category, pages: {} });
//     const page = (mod.pages[p.page] ||= { actions: [], tabs: {} });
//     const node = p.tab ? (page.tabs[p.tab] ||= []) : page.actions;
//     node.push({ id: String(p._id), code: p.code, action: p.action });
//   }
//   return tree;
// }

// (async () => {
//   await mongoose.connect(process.env.MONGO_URI);
//   console.log('▶ syncing modules:', TARGET_MODULES.join(', '));

//   // 1. upsert permission docs for the target modules
//   const flat = flatten(TARGET_MODULES);
//   await Permission.bulkWrite(flat.map((p) => ({
//     updateOne: { filter: { code: p.code },
//       update: { $set: { ...p, is_active: true } }, upsert: true },
//   })));
//   console.log(`  upserted ${flat.length} permission doc(s)`);

//   // 2. additive grants to existing system roles (never overwrites customizations)
//   const all = await Permission.find({
//     is_active: true,
//     module: { $in: TARGET_MODULES },
//   });

//   for (const [name, grants] of Object.entries(systemRoles)) {
//     if (name === 'super_admin') continue;
//     const role = await Role.findOne({ name });
//     if (!role) { console.log(`  = ${name}: role not found, skip`); continue; }

//     const ids = resolveGrants(grants, all, TARGET_MODULES);
//     if (!ids.length) { console.log(`  = ${name}: no grants needed`); continue; }

//     const result = await Role.updateOne(
//       { _id: role._id },
//       { $addToSet: { permissions: { $each: ids.map((i) => new mongoose.Types.ObjectId(i)) } } }
//     );
//     console.log(`  + ${name}: added ${ids.length} perm(s) (modified=${result.modifiedCount})`);
//   }

//   // 3. super_admin gets everything in target modules
//   const superAdmin = await Role.findOne({ name: 'super_admin' });
//   if (superAdmin) {
//     await Role.updateOne(
//       { _id: superAdmin._id },
//       { $addToSet: { permissions: { $each: all.map((p) => p._id) } } }
//     );
//     console.log('  + super_admin: ensured all target perms');
//   }

//   // 4. print the sidebar tree for the frontend
//   const fresh = await Permission.find({
//     is_active: true,
//     module: { $in: TARGET_MODULES },
//   }).sort({ module: 1, page: 1, tab: 1, action: 1 });

//   console.log('\n🌳 frontend sidebar tree:');
//   console.log(JSON.stringify(buildTree(fresh), null, 2));

//   await mongoose.disconnect();
// })().catch((e) => { console.error('❌', e.message); process.exit(1); });
// scripts/syncPermissionModules.js
// Adds any permission that is in the catalog but missing from the database.
// It does NOT give anything to office_staff / faculty / users: the admin ticks those.
//   node scripts/syncPermissionModules.js --check   (only lists what is missing)
//   node scripts/syncPermissionModules.js           (writes)
require('dotenv').config();
const mongoose = require('mongoose');
const Permission = require('../modules/rbac/models/Permission');
const Role = require('../modules/rbac/models/Role');
const { modules, code } = require('../config/permissionCatalog');

function flatten() {
  const out = [];
  for (const m of modules) {
    const module = m.key.toUpperCase();
    const base = { module, page: m.page, category: m.category };
    for (const a of m.actions) {
      out.push({ ...base, code: code(module, m.page, a), tab: null, action: a.toUpperCase() });
    }
    for (const t of m.tabs || []) {
      for (const a of t.actions || m.actions) {
        out.push({ ...base, code: code(module, m.page, t.name, a), tab: t.name, action: a.toUpperCase() });
      }
    }
  }
  return out;
}

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Database:', mongoose.connection.host, '/', mongoose.connection.name);

  const flat = flatten();
  const codes = flat.map((p) => p.code);
  const existing = await Permission.find({ code: { $in: codes }, is_active: true }).select('code').lean();
  const have = new Set(existing.map((p) => p.code));
  const missing = codes.filter((c) => !have.has(c));
  console.log(`Catalog: ${codes.length}, missing in database: ${missing.length}`);
  missing.forEach((c) => console.log('  -', c));

  if (!process.argv.includes('--check')) {
    await Permission.bulkWrite(flat.map((p) => ({
      updateOne: { filter: { code: p.code }, update: { $set: { ...p, is_active: true } }, upsert: true },
    })));
    const all = await Permission.find({ code: { $in: codes } }).select('_id').lean();
    await Role.updateOne({ name: 'super_admin' }, { $addToSet: { permissions: { $each: all.map((p) => p._id) } } });
    console.log('Done.');
  }

  await mongoose.disconnect();
})().catch((e) => { console.error('Failed:', e.message); process.exit(1); });