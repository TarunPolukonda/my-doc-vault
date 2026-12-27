/**
 * Generate a bcrypt hash for updating app_users.password_hash
 * Usage: node scripts/hash-password.mjs "your-new-password"
 */
import bcrypt from "bcryptjs";

const password = process.argv[2];
if (!password) {
  console.error("Usage: node scripts/hash-password.mjs \"your-password\"");
  process.exit(1);
}

const hash = await bcrypt.hash(password, 10);
console.log(hash);
console.log("\nSQL:");
console.log(
  `update public.app_users set password_hash = '${hash}' where username = 'USERNAME';`,
);