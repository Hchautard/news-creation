import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { env } from '../environments/env';

/** Client Supabase unique, partagé par la connexion, la base et le stockage. */
@Injectable({ providedIn: 'root' })
export class SupabaseService {
  readonly client: SupabaseClient = createClient(env.supabaseUrl, env.supabaseKey);
}
