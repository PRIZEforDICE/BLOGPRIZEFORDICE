import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { auth, storage } from '../firebase';

export type MediaUploadTarget = 'firebase' | 'github';

export interface GithubMediaConfig {
  owner: string;
  repo: string;
  branch: string;
  folder: string;
  token: string;
}

export interface MediaUploadResult {
  url: string;
  target: MediaUploadTarget;
  path: string;
}

const TARGET_STORAGE_KEY = 'pfd_media_upload_target_v1';
const GITHUB_CONFIG_STORAGE_KEY = 'pfd_github_media_cfg_v1';

export const DEFAULT_GITHUB_MEDIA_CONFIG: GithubMediaConfig = {
  owner: 'PRIZEforDICE',
  repo: 'BLOGPRIZEFORDICE',
  branch: 'main',
  folder: 'public/uploads',
  token: '',
};

export const IMAGE_FILE_INPUT_ACCEPT =
  'image/jpeg,image/png,image/webp,image/gif,image/avif';

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

const ALLOWED_IMAGE_EXT_REGEX = /\.(jpe?g|png|webp|gif|avif)$/i;
const VIDEO_FILE_REGEX =
  /^video\/|\.(mp4|mov|m4v|webm|avi|mkv|wmv|flv|3gp|ogv|mpeg|mpg)$/i;

const MAX_RAW_FILE_BYTES = 15 * 1024 * 1024; // 15 MB
const MAX_DIMENSION_PX = 2048;

export function loadPreferredUploadTarget(): MediaUploadTarget {
  try {
    const saved = window.localStorage.getItem(TARGET_STORAGE_KEY);
    return saved === 'github' ? 'github' : 'firebase';
  } catch {
    return 'firebase';
  }
}

export function savePreferredUploadTarget(target: MediaUploadTarget): void {
  try {
    window.localStorage.setItem(TARGET_STORAGE_KEY, target);
  } catch {
    // Ignore storage quota errors
  }
}

export function loadGithubMediaConfig(): GithubMediaConfig {
  try {
    const raw = window.localStorage.getItem(GITHUB_CONFIG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GITHUB_MEDIA_CONFIG };
    const parsed = JSON.parse(raw) as Partial<GithubMediaConfig>;
    return {
      owner: (parsed.owner || DEFAULT_GITHUB_MEDIA_CONFIG.owner).trim(),
      repo: (parsed.repo || DEFAULT_GITHUB_MEDIA_CONFIG.repo).trim(),
      branch: (parsed.branch || DEFAULT_GITHUB_MEDIA_CONFIG.branch).trim(),
      folder: (parsed.folder || DEFAULT_GITHUB_MEDIA_CONFIG.folder).trim(),
      token: typeof parsed.token === 'string' ? parsed.token.trim() : '',
    };
  } catch {
    return { ...DEFAULT_GITHUB_MEDIA_CONFIG };
  }
}

export function saveGithubMediaConfig(config: GithubMediaConfig): GithubMediaConfig {
  const clean: GithubMediaConfig = {
    owner: config.owner.trim() || DEFAULT_GITHUB_MEDIA_CONFIG.owner,
    repo: config.repo.trim() || DEFAULT_GITHUB_MEDIA_CONFIG.repo,
    branch: config.branch.trim() || DEFAULT_GITHUB_MEDIA_CONFIG.branch,
    folder:
      config.folder.trim().replace(/^\/+|\/+$/g, '') ||
      DEFAULT_GITHUB_MEDIA_CONFIG.folder,
    token: config.token.trim(),
  };
  try {
    window.localStorage.setItem(GITHUB_CONFIG_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota errors
  }
  return clean;
}

export function validateImageFileOnly(file: File): void {
  const mime = (file.type || '').toLowerCase();
  const name = file.name || '';

  if (VIDEO_FILE_REGEX.test(mime) || VIDEO_FILE_REGEX.test(name)) {
    throw new Error(
      'ไม่รองรับไฟล์วิดีโอหรือคลิป กรุณาเลือกเฉพาะไฟล์รูปภาพเท่านั้น (.jpg, .png, .webp, .gif, .avif)'
    );
  }

  const mimeOk = mime ? ALLOWED_IMAGE_MIME_TYPES.has(mime) : true;
  const extOk = ALLOWED_IMAGE_EXT_REGEX.test(name);

  if (!mimeOk || !extOk) {
    throw new Error(
      'รองรับเฉพาะไฟล์รูปภาพ .jpg, .jpeg, .png, .webp, .gif และ .avif เท่านั้น (ไม่รองรับคลิปวิดีโอหรือไฟล์ประเภทอื่น)'
    );
  }

  if (file.size <= 0) {
    throw new Error('ไฟล์รูปภาพไม่ถูกต้องหรือมีขนาด 0 ไบต์');
  }

  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('ไฟล์รูปภาพมีขนาดใหญ่เกิน 15 MB กรุณาย่อขนาดไฟล์ก่อนอัปโหลด');
  }
}

function sanitizeBaseFilename(rawName: string): string {
  const withoutExt = rawName.replace(/\.[^.]+$/, '');
  const slug = withoutExt
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  return slug || 'dice-image';
}

function getFileExtension(file: File): string {
  const match = file.name.toLowerCase().match(/\.([a-z0-9]+)$/);
  if (match && ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'].includes(match[1])) {
    return match[1] === 'jpeg' ? 'jpg' : match[1];
  }
  if (file.type === 'image/png') return 'png';
  if (file.type === 'image/webp') return 'webp';
  if (file.type === 'image/gif') return 'gif';
  if (file.type === 'image/avif') return 'avif';
  return 'jpg';
}

async function prepareImageForUpload(
  file: File
): Promise<{ blob: Blob; ext: string; contentType: string }> {
  validateImageFileOnly(file);

  const originalExt = getFileExtension(file);
  const originalMime = file.type || `image/${originalExt === 'jpg' ? 'jpeg' : originalExt}`;

  // Preserve animated GIFs and AVIF untouched
  if (originalExt === 'gif' || originalExt === 'avif') {
    return { blob: file, ext: originalExt, contentType: originalMime };
  }

  // Decode and resize only if dimensions > 2048px or size > 1.8 MB
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('ไม่สามารถอ่านข้อมูลไฟล์รูปภาพนี้ได้'));
      el.src = objectUrl;
    });

    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;

    const needsResize = width > MAX_DIMENSION_PX || height > MAX_DIMENSION_PX;
    const needsCompress = file.size > 1.8 * 1024 * 1024;

    if (!needsResize && !needsCompress) {
      return { blob: file, ext: originalExt, contentType: originalMime };
    }

    const scale = needsResize
      ? Math.min(MAX_DIMENSION_PX / width, MAX_DIMENSION_PX / height)
      : 1;
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { blob: file, ext: originalExt, contentType: originalMime };
    }

    ctx.drawImage(img, 0, 0, targetW, targetH);

    const preferWebp = originalExt !== 'png' || file.size > 2.5 * 1024 * 1024;
    const targetMime = preferWebp ? 'image/webp' : 'image/png';
    const targetExt = preferWebp ? 'webp' : 'png';

    const converted = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((result) => resolve(result), targetMime, 0.88);
    });

    if (!converted || converted.size === 0) {
      return { blob: file, ext: originalExt, contentType: originalMime };
    }

    if (!needsResize && converted.size >= file.size) {
      return { blob: file, ext: originalExt, contentType: originalMime };
    }

    return {
      blob: converted,
      ext: converted.type === 'image/webp' ? 'webp' : targetExt,
      contentType: converted.type || targetMime,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function buildUniqueStorageFilename(originalName: string, ext: string): {
  yearMonth: string;
  filename: string;
} {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const slug = sanitizeBaseFilename(originalName);
  const rand = Math.random().toString(36).slice(2, 6);
  return {
    yearMonth: `${yyyy}-${mm}`,
    filename: `${Date.now()}-${rand}-${slug}.${ext}`,
  };
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx < 0) {
        reject(new Error('แปลงไฟล์รูปภาพไม่สำเร็จ'));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error('อ่านไฟล์รูปภาพไม่สำเร็จ'));
    reader.readAsDataURL(blob);
  });
}

export async function uploadImageToFirebase(
  file: File,
  onProgress?: (percent: number) => void
): Promise<MediaUploadResult> {
  if (!auth.currentUser) {
    throw new Error('กรุณาเข้าสู่ระบบแอดมินก่อนอัปโหลดรูปภาพ');
  }

  onProgress?.(10);
  const { blob, ext, contentType } = await prepareImageForUpload(file);
  const { yearMonth, filename } = buildUniqueStorageFilename(file.name, ext);
  const storagePath = `blog-media/${yearMonth}/${filename}`;
  const storageRef = ref(storage, storagePath);

  return new Promise<MediaUploadResult>((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, blob, {
      contentType,
      cacheControl: 'public,max-age=31536000',
    });

    task.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0) {
          const pct = Math.min(
            95,
            Math.max(15, Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 90) + 10)
          );
          onProgress?.(pct);
        }
      },
      (err) => {
        const code = (err as { code?: string })?.code || '';
        if (code === 'storage/unauthorized' || code.includes('unauthorized')) {
          reject(
            new Error(
              'Firebase Storage ยังไม่อนุญาตสิทธิ์เขียนไฟล์ กรุณาเปิดสิทธิ์ Storage Rules ใน Firebase Console หรือสลับไปอัปโหลดผ่าน GitHub ด้านบนครับ'
            )
          );
          return;
        }
        if (code === 'storage/canceled') {
          reject(new Error('ยกเลิกการอัปโหลดรูปภาพแล้ว'));
          return;
        }
        reject(
          new Error(
            err instanceof Error
              ? `อัปโหลดไปที่ Firebase ไม่สำเร็จ: ${err.message}`
              : 'อัปโหลดไปที่ Firebase ไม่สำเร็จ'
          )
        );
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          if (url.length > 500) {
            reject(new Error('ลิงก์รูปภาพยาวเกินกว่าที่ระบบรองรับ'));
            return;
          }
          onProgress?.(100);
          resolve({ url, target: 'firebase', path: storagePath });
        } catch (err) {
          reject(
            new Error(
              err instanceof Error
                ? `ดึงลิงก์รูปภาพจาก Firebase ไม่สำเร็จ: ${err.message}`
                : 'ดึงลิงก์รูปภาพจาก Firebase ไม่สำเร็จ'
            )
          );
        }
      }
    );
  });
}

export async function uploadImageToGithub(
  file: File,
  config: GithubMediaConfig,
  onProgress?: (percent: number) => void
): Promise<MediaUploadResult> {
  const cleanOwner = config.owner.trim();
  const cleanRepo = config.repo.trim();
  const cleanBranch = config.branch.trim() || 'main';
  const cleanFolder = config.folder.trim().replace(/^\/+|\/+$/g, '') || 'public/uploads';
  const cleanToken = config.token.trim();

  if (!cleanOwner || !cleanRepo) {
    throw new Error('กรุณาระบุชื่อเจ้าของ (Owner) และชื่อ Repository บน GitHub');
  }
  if (!cleanToken) {
    throw new Error('กรุณาใส่ GitHub Token (สิทธิ์ Contents: Read & write) ก่อนอัปโหลด');
  }

  onProgress?.(15);
  const { blob, ext } = await prepareImageForUpload(file);
  onProgress?.(35);
  const base64Content = await blobToBase64(blob);
  onProgress?.(55);

  const { yearMonth, filename } = buildUniqueStorageFilename(file.name, ext);
  const repoPath = `${cleanFolder}/${yearMonth}/${filename}`;
  const encodedRepoPath = repoPath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');

  const apiUrl = `https://api.github.com/repos/${encodeURIComponent(
    cleanOwner
  )}/${encodeURIComponent(cleanRepo)}/contents/${encodedRepoPath}`;

  const response = await fetch(apiUrl, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${cleanToken}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: `media: upload ${filename}`,
      content: base64Content,
      branch: cleanBranch,
    }),
  });

  if (!response.ok) {
    let apiMessage = '';
    try {
      const errJson = (await response.json()) as { message?: string };
      apiMessage = errJson.message || '';
    } catch {
      // Ignore json parse failure
    }
    if (response.status === 401) {
      throw new Error('GitHub Token ไม่ถูกต้องหรือหมดอายุ กรุณาตรวจสอบ Token ใหม่อีกครั้ง');
    }
    if (response.status === 403 || response.status === 404) {
      throw new Error(
        `ไม่พบ Repository "${cleanOwner}/${cleanRepo}" สาขา "${cleanBranch}" หรือ Token ไม่มีสิทธิ์ Contents: Read & write`
      );
    }
    throw new Error(
      apiMessage
        ? `อัปโหลดเข้า GitHub ไม่สำเร็จ (${response.status}): ${apiMessage}`
        : `อัปโหลดเข้า GitHub ไม่สำเร็จ (${response.status})`
    );
  }

  onProgress?.(95);
  const rawUrl = `https://raw.githubusercontent.com/${cleanOwner}/${cleanRepo}/${cleanBranch}/${repoPath}`;
  if (rawUrl.length > 500) {
    throw new Error('ลิงก์รูปภาพบน GitHub ยาวเกิน 500 ตัวอักษร กรุณาย่อชื่อโฟลเดอร์');
  }
  onProgress?.(100);
  return { url: rawUrl, target: 'github', path: repoPath };
}
