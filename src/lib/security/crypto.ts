import { createCipheriv, createDecipheriv, randomBytes } from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;

export interface EncryptedBlob {
  ciphertext: string; // base64
  iv: string; // base64
  tag: string; // base64
}

function getMasterKey(): Buffer {
  const raw = process.env.ENCRYPTION_MASTER_KEY;
  if (!raw) {
    throw new Error("ENCRYPTION_MASTER_KEY is not configured.");
  }

  const buf = /^[0-9a-fA-F]{64}$/.test(raw)
    ? Buffer.from(raw, "hex")
    : Buffer.from(raw, "base64");

  if (buf.length !== 32) {
    throw new Error(
      "ENCRYPTION_MASTER_KEY must decode to exactly 32 bytes (256 bits)."
    );
  }
  return buf;
}

export function isEncryptionConfigured(): boolean {
  try {
    getMasterKey();
    return Boolean(process.env.DATABASE_URL);
  } catch {
    return false;
  }
}

export function encryptWithKey(plaintext: Buffer, key: Buffer): EncryptedBlob {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    ciphertext: encrypted.toString("base64"),
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
  };
}

export function decryptWithKey(blob: EncryptedBlob, key: Buffer): Buffer {
  const decipher = createDecipheriv(
    ALGORITHM,
    key,
    Buffer.from(blob.iv, "base64")
  );
  decipher.setAuthTag(Buffer.from(blob.tag, "base64"));
  return Buffer.concat([
    decipher.update(Buffer.from(blob.ciphertext, "base64")),
    decipher.final(),
  ]);
}

export function generateWrappedUserKey(): {
  plainKey: Buffer;
  wrapped: EncryptedBlob;
} {
  const plainKey = randomBytes(32);
  const wrapped = encryptWithKey(plainKey, getMasterKey());
  return { plainKey, wrapped };
}

export function unwrapUserKey(wrapped: EncryptedBlob): Buffer {
  return decryptWithKey(wrapped, getMasterKey());
}
