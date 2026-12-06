import { storeConfig } from '../config/storeConfig'
import { httpClient } from '../lib/httpClient'
import type { GearImage } from '../interface'

export const mediaApi = new class MediaApi {
  validateFiles(files: File[]): string | null {
    if (files.length === 0) return 'Pilih minimal 1 file foto.'
    if (files.length > storeConfig.media.maxFilesPerUpload) {
      return `Maksimal ${storeConfig.media.maxFilesPerUpload} foto per unggahan.`
    }
    for (const file of files) {
      if (!(storeConfig.media.allowedMimeTypes as readonly string[]).includes(file.type)) {
        return `Format "${file.name}" tidak didukung (gunakan JPG, PNG, atau WEBP).`
      }
      if (file.size > storeConfig.media.maxFileSizeBytes) {
        return `Ukuran "${file.name}" melebihi batas 5 MB.`
      }
    }
    return null
  }

  uploadPhotos(productId: string, files: File[], options: { altText?: string; isPrimary?: boolean }) {
    const formData = new FormData()
    for (const file of files) formData.append('photos', file)
    if (options.altText) formData.append('altText', options.altText)
    if (options.isPrimary) formData.append('isPrimary', 'true')
    return httpClient.post<GearImage[]>(`/api/admin/gear/${encodeURIComponent(productId)}/photos`, formData)
  }

  setPrimary(productId: string, imageId: string) {
    return httpClient.patch<GearImage[]>(
      `/api/admin/gear/${encodeURIComponent(productId)}/photos/${encodeURIComponent(imageId)}/primary`,
    )
  }

  reorder(productId: string, imageIds: string[]) {
    return httpClient.patch<GearImage[]>(`/api/admin/gear/${encodeURIComponent(productId)}/photos/order`, { imageIds })
  }

  remove(imageId: string) {
    return httpClient.delete<{ productId: string; images: GearImage[] }>(
      `/api/admin/gear/photos/${encodeURIComponent(imageId)}`,
    )
  }
}()
