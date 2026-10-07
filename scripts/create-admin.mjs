// Creates an admin user and prints a one-time link to set the password.
// Usage: npm run create-admin -- "Full Name" email@example.com [--remote]
import { execFileSync } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';

const args = process.argv.slice(2);
const remote = args.includes('--remote');
const [name, email] = args.filter((a) => !a.startsWith('--'));
if (!name || !email) {
  console.error('Usage: npm run create-admin -- "Full Name" email@example.com [--remote]');
  process.exit(1);
}

const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const id = randomUUID();
const token = randomBytes(18).toString('base64url');
const now = Date.now();
const expires = now + 1000 * 60 * 60 * 24 * 3;

const sql = [
  `INSERT INTO user (id, name, email, email_verified, role, created_at, updated_at) VALUES (${q(id)}, ${q(name)}, ${q(email.toLowerCase())}, 1, 'admin', ${now}, ${now});`,
  `INSERT INTO verification (id, identifier, value, expires_at, created_at, updated_at) VALUES (${q(randomUUID())}, ${q(`reset-password:${token}`)}, ${q(id)}, ${expires}, ${now}, ${now});`,
].join('\n');

execFileSync('npx', ['wrangler', 'd1', 'execute', 'fwg', remote ? '--remote' : '--local', '--command', sql], { stdio: 'inherit' });

const base = remote ? 'https://www.filipinoworkers-greece.com' : 'http://localhost:4321';
console.log(`\nAdmin created. Set the password within 3 days:\n${base}/admin/set-password?token=${token}\n`);
