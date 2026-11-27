import { computed, inject, Injectable, signal } from '@angular/core';
import { Session } from '@supabase/supabase-js';
import { SupabaseService } from './supabase.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private supabase = inject(SupabaseService).client;

  readonly session = signal<Session | null>(null);
  /** Passe à true une fois la session restaurée (ou absente) au démarrage. */
  readonly ready = signal(false);
  readonly user = computed(() => this.session()?.user ?? null);
  /** Même règle que les politiques RLS : app_metadata.role = 'admin'. */
  readonly isAdmin = computed(() => this.user()?.app_metadata?.['role'] === 'admin');

  constructor() {
    // Appelé immédiatement avec la session enregistrée (INITIAL_SESSION), puis à chaque
    // connexion, déconnexion ou renouvellement du jeton.
    this.supabase.auth.onAuthStateChange((_event, session) => {
      this.session.set(session);
      this.ready.set(true);
    });
  }

  async signIn(email: string, password: string): Promise<void> {
    const { error } = await this.supabase.auth.signInWithPassword({ email, password });
    if (error) {
      throw new Error(
        error.code === 'invalid_credentials' ? 'Email ou mot de passe incorrect.' : error.message,
      );
    }
  }

  async signOut(): Promise<void> {
    await this.supabase.auth.signOut();
  }
}
