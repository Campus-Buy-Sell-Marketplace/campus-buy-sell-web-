// ============================================================
// LAVSA Web — Upload Service
// Uploads images to /api/upload using multipart/form-data
// ============================================================

import api from './api';

export interface UploadResponse {
  url: string;
  filename: string;
  size: number;
}

const MAX_DATA_URL_LENGTH = 70_000;

async function compressImageToDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to load image for compression.'));
      image.src = objectUrl;
    });

    const attempts: Array<{ maxDim: number; quality: number }> = [
      { maxDim: 640, quality: 0.78 },
      { maxDim: 520, quality: 0.68 },
      { maxDim: 420, quality: 0.58 },
      { maxDim: 320, quality: 0.5 },
    ];

    for (const { maxDim, quality } of attempts) {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context unavailable.');
      ctx.drawImage(img, 0, 0, width, height);

      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= MAX_DATA_URL_LENGTH) {
        return dataUrl;
      }
    }

    throw new Error('Image is too large even after compression. Please try a smaller image.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export const uploadService = {
  async uploadImage(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('image', file);

    try {
      // Do NOT set Content-Type manually — the browser must auto-set it with
      // the multipart boundary. Explicitly delete the default json header so
      // Axios doesn't override it and break the boundary.
      const response = await api.post<UploadResponse>('/upload', formData, {
        headers: {
          'Content-Type': undefined,
        },
      });
      return response.data.url;
    } catch (err: any) {
      // Re-throw explicit 4xx validation errors (e.g., invalid file type/size)
      if (err?.response?.status && err.response.status >= 400 && err.response.status < 500) {
        throw err;
      }
      // Fallback: compress image locally to a compact JPEG data URL if /api/upload is unavailable
      return compressImageToDataUrl(file);
    }
  },
};
