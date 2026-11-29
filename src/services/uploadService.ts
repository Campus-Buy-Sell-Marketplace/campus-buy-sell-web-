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

export const uploadService = {
  async uploadImage(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('image', file);

    // Do NOT set Content-Type manually — the browser must auto-set it with
    // the multipart boundary. Explicitly delete the default json header so
    // Axios doesn't override it and break the boundary.
    const response = await api.post<UploadResponse>('/upload', formData, {
      headers: {
        'Content-Type': undefined,
      },
    });

    return response.data.url;
  },
};
