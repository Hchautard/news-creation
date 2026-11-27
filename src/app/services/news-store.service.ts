import { computed, inject, Injectable, signal } from '@angular/core';
import News, { NewsSubmission } from '../models/News';
import { extractCategories, toPayload } from '../models/news.utils';
import { errorMessage } from '../utils/errors';
import { DatabaseService } from './db.service';
import { StorageService } from './storage.service';

export interface CategoryUsage {
  name: string;
  count: number;
}

/**
 * Liste des news partagée par tous les onglets : un seul chargement, rechargée après
 * chaque modification, pour que création, édition et gestion restent synchronisées.
 */
@Injectable({ providedIn: 'root' })
export class NewsStore {
  private db = inject(DatabaseService);
  private storage = inject(StorageService);

  readonly all = signal<News[]>([]);
  readonly loading = signal(false);
  readonly loaded = signal(false);
  readonly error = signal<string | null>(null);

  readonly active = computed(() => this.all().filter(n => !n.deleted_at));
  readonly trashed = computed(() =>
    this.all()
      .filter(n => !!n.deleted_at)
      .sort((a, b) => (b.deleted_at ?? '').localeCompare(a.deleted_at ?? '')),
  );
  readonly categories = computed(() => extractCategories(this.active()));
  /** Nombre de news par catégorie, corbeille comprise (un renommage les touche aussi). */
  readonly categoryUsage = computed<CategoryUsage[]>(() => {
    const counts = new Map<string, number>();
    for (const n of this.all()) {
      if (n.category) counts.set(n.category, (counts.get(n.category) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  });

  async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.all.set(await this.db.listNews());
      this.error.set(null);
      this.loaded.set(true);
    } catch (error) {
      console.error(error);
      this.error.set(errorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  reset(): void {
    this.all.set([]);
    this.loaded.set(false);
    this.error.set(null);
  }

  find(id: number): News | undefined {
    return this.all().find(n => n.id === id);
  }

  async create({ value, imageFile }: NewsSubmission): Promise<News> {
    const image = imageFile ? await this.storage.upload(imageFile) : value.image;
    try {
      const created = await this.db.createNews({ ...toPayload(value), image });
      await this.load();
      return created;
    } catch (error) {
      if (imageFile) await this.discardImages([image]);
      throw error;
    }
  }

  async update(id: number, { value, imageFile }: NewsSubmission): Promise<News> {
    const previousImage = this.find(id)?.image ?? null;
    const image = imageFile ? await this.storage.upload(imageFile) : value.image;
    let updated: News;
    try {
      updated = await this.db.updateNews(id, { ...toPayload(value), image });
    } catch (error) {
      if (imageFile) await this.discardImages([image]);
      throw error;
    }
    if (previousImage && previousImage !== image) {
      await this.discardImages([previousImage], [id]);
    }
    await this.load();
    return updated;
  }

  /** Copie en brouillon, pour ne pas apparaître sur le portfolio avant relecture. */
  async duplicate(news: News): Promise<News> {
    const created = await this.db.createNews({
      title: `${news.title} (copie)`,
      description: news.description,
      content: news.content,
      date_event: news.date_event,
      category: news.category,
      location: news.location,
      image: news.image,
      status: 'draft',
      publish_at: null,
    });
    await this.load();
    return created;
  }

  async trash(ids: number[]): Promise<void> {
    await this.db.setDeletedAt(ids, new Date().toISOString());
    await this.load();
  }

  async restore(ids: number[]): Promise<void> {
    await this.db.setDeletedAt(ids, null);
    await this.load();
  }

  async deletePermanently(ids: number[]): Promise<void> {
    const images = this.all()
      .filter(n => ids.includes(n.id))
      .map(n => n.image);
    await this.db.deleteNews(ids);
    await this.discardImages(images, ids);
    await this.load();
  }

  async renameCategory(from: string, to: string): Promise<number> {
    const count = await this.db.renameCategory(from, to.trim());
    await this.load();
    return count;
  }

  /**
   * Supprime du bucket les images qu'aucune autre news n'utilise (une copie partage
   * l'image de l'original). Un échec laisse un fichier orphelin sans bloquer l'action.
   */
  private async discardImages(urls: (string | null)[], ignoredIds: number[] = []): Promise<void> {
    const stillUsed = new Set(
      this.all()
        .filter(n => !ignoredIds.includes(n.id))
        .map(n => n.image),
    );
    const unused = [...new Set(urls)].filter(url => url && !stillUsed.has(url));
    try {
      await this.storage.remove(unused);
    } catch (error) {
      console.warn("Image non supprimée du stockage :", error);
    }
  }
}
