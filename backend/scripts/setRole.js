import 'dotenv/config';
import { db } from '../src/config/firebase.js';
import { ROLES } from '../src/validators/inputValidator.js';

const [uid, role] = process.argv.slice(2);
if (!uid || !ROLES.includes(role) || role === 'student') {
  throw new Error('Usage: node scripts/setRole.js UID supervisor|administrator|delivery|technician');
}
const user = db.collection('users').doc(uid);
if (!(await user.get()).exists) throw new Error('Create the user profile first.');
await user.update({ role });
console.log('Role updated.');
