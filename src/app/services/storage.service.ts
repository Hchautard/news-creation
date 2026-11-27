import { inject, Injectable } from '@angular/core';
import { SupabaseService } from './supabase.service';

export const IMAGE_BUCKET = 'news-images';
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];

/** Images des news dans Supabase Storage (bucket public : l'URL suffit pour les afficher). */
@Injectable({ providedIn: 'root' })
export class StorageService {
  private supabase = inject(SupabaseService).client;

  /** Message d'erreur si le fichier ne peut pas être envoyé, sinon null. */
  validate(file: File): string | null {
    if (!IMAGE_TYPES.includes(file.type)) {
      return 'Format non pris en charge : JPEG, PNG, WebP, GIF ou AVIF.';
    }
    if (file.size > IMAGE_MAX_BYTES) {
      return `Image trop lourde (${(file.size / 1024 / 1024).toFixed(1)} Mo) : 5 Mo maximum.`;
    }
    return null;
  }

  /** Envoie l'image sous un nom unique et renvoie son URL publique. */
  async upload(file: File): Promise<string> {
    const extension = file.name.split('.').pop()?.toLowerCase() || 'img';
    const path = `${crypto.randomUUID()}.${extension}`;
    const bucket = this.supabase.storage.from(IMAGE_BUCKET);
    const { error } = await bucket.upload(path, file, {
      contentType: file.type,
      cacheControl: '31536000', // nom unique : le fichier ne change jamais
      upsert: false,
    });
    if (error) throw error;
    return bucket.getPublicUrl(path).data.publicUrl;
  }

  /** Supprime les images du bucket ; les URL hébergées ailleurs sont ignorées. */
  async remove(urls: (string | null)[]): Promise<void> {
    const paths = urls.map(url => (url ? pathInBucket(url) : null)).filter((p): p is string => !!p);
    if (paths.length === 0) return;
    const { error } = await this.supabase.storage.from(IMAGE_BUCKET).remove(paths);
    if (error) throw error;
  }
}

export function pathInBucket(url: string): string | null {
  const marker = `/storage/v1/object/public/${IMAGE_BUCKET}/`;
  const index = url.indexOf(marker);
  if (index === -1) return null;
  return decodeURIComponent(url.slice(index + marker.length).split(/[?#]/)[0]) || null;
}
