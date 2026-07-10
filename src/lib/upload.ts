// Shared upload validation for admin image uploads.

export const MAX_UPLOAD_SIZE_BYTES = Number(process.env.UPLOAD_MAX_FILE_SIZE_MB || 5) * 1024 * 1024

export const ALLOWED_UPLOAD_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'] as const

const ALLOWED_MIME_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
}

// Magic-byte signatures — the client-supplied MIME type and file extension are both
// trivially spoofable, so we sniff the actual file content before trusting it.
function sniffImageType(buffer: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg'
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47 &&
    buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a
  ) return 'png'
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) return 'webp'
  return null
}

export type UploadValidationResult =
  | { ok: true }
  | { ok: false; error: string }

/** Validates a to-be-uploaded image: extension, declared MIME type, size, and actual content. */
export function validateImageUpload(
  filename: string,
  declaredType: string,
  size: number,
  buffer: Buffer
): UploadValidationResult {
  if (size <= 0) {
    return { ok: false, error: 'File is empty' }
  }
  if (size > MAX_UPLOAD_SIZE_BYTES) {
    return {
      ok: false,
      error: `File exceeds the ${(MAX_UPLOAD_SIZE_BYTES / (1024 * 1024)).toFixed(0)}MB size limit`,
    }
  }

  const ext = filename.split('.').pop()?.toLowerCase() || ''
  if (!ALLOWED_UPLOAD_EXTENSIONS.includes(ext as (typeof ALLOWED_UPLOAD_EXTENSIONS)[number])) {
    return {
      ok: false,
      error: `Unsupported file extension. Allowed: ${ALLOWED_UPLOAD_EXTENSIONS.join(', ')}`,
    }
  }

  if (declaredType && declaredType !== ALLOWED_MIME_TYPES[ext]) {
    return { ok: false, error: 'File extension does not match its content type' }
  }

  const sniffed = sniffImageType(buffer)
  if (!sniffed) {
    return { ok: false, error: 'File content is not a recognized image (jpg, png, or webp)' }
  }
  // jpg/jpeg both sniff to 'jpg'
  const extFamily = ext === 'jpeg' ? 'jpg' : ext
  if (sniffed !== extFamily) {
    return { ok: false, error: 'File content does not match its extension' }
  }

  return { ok: true }
}
