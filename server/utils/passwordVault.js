// Reversible encryption for employee passwords so an admin can look up the password
// they assigned. Login never uses this: it always checks the bcrypt hash in password_hash.
//
// Key: PASSWORD_ENCRYPTION_KEY if set, otherwise derived from JWT_SECRET.
// If the key changes, previously stored passwords can no longer be read (decrypt returns null)
// and the admin simply sets a new password.
const crypto = require("crypto");

const ALGORITHM = "aes-256-gcm";

const getKey = () => {
  const secret = process.env.PASSWORD_ENCRYPTION_KEY || process.env.JWT_SECRET;
  if (!secret) return null;
  return crypto.createHash("sha256").update(`password-vault:${secret}`).digest();
};

const encryptPassword = (plain) => {
  const key = getKey();
  if (!key || !plain) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(String(plain), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv, tag, encrypted].map((part) => part.toString("base64")).join(".");
};

const decryptPassword = (stored) => {
  const key = getKey();
  if (!key || !stored) return null;
  try {
    const [iv, tag, encrypted] = stored.split(".").map((part) => Buffer.from(part, "base64"));
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
};

module.exports = { encryptPassword, decryptPassword };
