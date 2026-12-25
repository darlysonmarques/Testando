// Backup protegido por senha: AES-256-GCM com chave derivada por PBKDF2-SHA256.
// A senha nunca é guardada; sem ela o arquivo não pode ser aberto.
export const BACKUP_PASSWORD_MIN = 8;
const ITERATIONS = 600000;
const MAX_ITERATIONS = 2000000; // um arquivo adulterado não pode travar o aparelho

const subtle = () => {
  const c = globalThis.crypto;
  if (!c || !c.subtle) throw new Error('Este aparelho não permite criptografar o backup.');
  return c.subtle;
};

function toBase64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

function fromBase64(text) {
  const bin = atob(text);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function deriveKey(password, salt, iterations) {
  const material = await subtle().importKey('raw', new TextEncoder().encode(password.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return subtle().deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export function isEncryptedBackup(obj) {
  return Boolean(obj && obj.app === 'axion' && obj.encrypted === true && typeof obj.data === 'string');
}

export async function encryptBackup(payload, password) {
  if (String(password || '').length < BACKUP_PASSWORD_MIN) {
    throw new Error(`A senha precisa ter pelo menos ${BACKUP_PASSWORD_MIN} caracteres.`);
  }
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt, ITERATIONS);
  const plain = new TextEncoder().encode(JSON.stringify(payload));
  const cipher = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv }, key, plain));
  return {
    app: 'axion',
    encrypted: true,
    version: 1,
    exportedAt: payload.exportedAt || new Date().toISOString(),
    iterations: ITERATIONS,
    salt: toBase64(salt),
    iv: toBase64(iv),
    data: toBase64(cipher)
  };
}

export async function decryptBackup(envelope, password) {
  const iterations = Number(envelope?.iterations);
  if (!isEncryptedBackup(envelope) || envelope.version !== 1 || !(iterations > 0 && iterations <= MAX_ITERATIONS)) {
    throw new Error('Arquivo protegido inválido ou de uma versão mais nova do app.');
  }
  try {
    const key = await deriveKey(String(password || ''), fromBase64(envelope.salt), iterations);
    const plain = await subtle().decrypt({ name: 'AES-GCM', iv: fromBase64(envelope.iv) }, key, fromBase64(envelope.data));
    return JSON.parse(new TextDecoder().decode(plain));
  } catch (_) {
    throw new Error('Senha incorreta ou arquivo danificado.');
  }
}
