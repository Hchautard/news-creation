import { inject, Injectable } from '@angular/core';
import News, { NewsPayload } from '../models/News';
import { SupabaseService } from './supabase.service';

/** Accès à la table `news`. Toutes les méthodes lèvent une erreur en cas d'échec. */
@Injectable({ providedIn: 'root' })
export class DatabaseService {
  private supabase = inject(SupabaseService).client;

  /** Toutes les news (brouillons et corbeille compris pour l'admin), les plus récentes d'abord. */
  async listNews(): Promise<News[]> {
    const { data, error } = await this.supabase
      .from('news')
      .select('*')
      .order('date_event', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  }

  async createNews(payload: NewsPayload): Promise<News> {
    const { data, error } = await this.supabase.from('news').insert(payload).select().single();
    if (error) throw error;
    return data;
  }

  async updateNews(id: number, patch: Partial<NewsPayload>): Promise<News> {
    const { data, error } = await this.supabase
      .from('news')
      .update(patch)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  /** Met à la corbeille (date) ou restaure (null). */
  async setDeletedAt(ids: number[], deletedAt: string | null): Promise<void> {
    const { data, error } = await this.supabase
      .from('news')
      .update({ deleted_at: deletedAt })
      .in('id', ids)
      .select('id');
    if (error) throw error;
    assertAffected(data);
  }

  async deleteNews(ids: number[]): Promise<void> {
    const { data, error } = await this.supabase.from('news').delete().in('id', ids).select('id');
    if (error) throw error;
    assertAffected(data);
  }

  /** Renomme une catégorie sur toutes les news qui la portent ; renvoie leur nombre. */
  async renameCategory(from: string, to: string): Promise<number> {
    const { data, error } = await this.supabase
      .from('news')
      .update({ category: to })
      .eq('category', from)
      .select('id');
    if (error) throw error;
    return data?.length ?? 0;
  }
}

/** Sous RLS, une écriture refusée ne lève pas d'erreur : elle ne touche simplement aucune ligne. */
function assertAffected(rows: unknown[] | null): void {
  if (!rows || rows.length === 0) {
    throw new Error("Aucune news n'a été modifiée : elles n'existent plus ou les droits manquent.");
  }
}
