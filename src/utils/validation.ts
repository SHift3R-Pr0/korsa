export function isValidSiret(raw: string): boolean {
  const digits = raw.replace(/\s+/g, '');
  if (!/^\d{9}$|^\d{14}$/.test(digits)) return false;
  // Standard Luhn check for French SIREN (9) / SIRET (14)
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let n = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  return sum % 10 === 0;
}

export function formatIban(raw: string): string {
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 34);
  return clean.replace(/(.{4})/g, '$1 ').trim();
}

export function isValidIban(raw: string): boolean {
  const clean = raw.toUpperCase().replace(/\s+/g, '');
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(clean)) return false;
  const rearranged = clean.slice(4) + clean.slice(0, 4);
  let remainder = 0;
  for (let i = 0; i < rearranged.length; i++) {
    const code = rearranged.charCodeAt(i);
    const chunk = code >= 65 && code <= 90 ? String(code - 55) : rearranged[i];
    for (let j = 0; j < chunk.length; j++) {
      remainder = (remainder * 10 + Number(chunk[j])) % 97;
    }
  }
  return remainder === 1;
}

export async function compressImageFile(
  file: File,
  maxWidth = 720,
  maxHeight = 720,
  maxBytes = 42000
): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Lecture fichier impossible'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Image invalide'));
    el.src = dataUrl;
  });

  const ratio = Math.min(1, maxWidth / img.width, maxHeight / img.height);
  const targetW = Math.max(1, Math.round(img.width * ratio));
  const targetH = Math.max(1, Math.round(img.height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl.slice(0, maxBytes);

  ctx.drawImage(img, 0, 0, targetW, targetH);

  let quality = 0.84;
  let result = canvas.toDataURL('image/jpeg', quality);
  while (result.length > maxBytes && quality > 0.32) {
    quality -= 0.1;
    result = canvas.toDataURL('image/jpeg', quality);
  }
  return result.slice(0, maxBytes + 12000);
}
