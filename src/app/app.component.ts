import { Component, effect, inject, untracked, viewChild } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { CategoryManagerComponent } from './components/category-manager/category-manager.component';
import { CreateFormComponent } from './components/create-form/create-form.component';
import { EditFormComponent } from './components/edit-form/edit-form.component';
import { LoginComponent } from './components/login/login.component';
import { ManageFormComponent } from './components/manage-form/manage-form.component';
import { TrashListComponent } from './components/trash-list/trash-list.component';
import { AuthService } from './services/auth.service';
import { NewsStore } from './services/news-store.service';

const EDIT_TAB = 1;

@Component({
  selector: 'app-root',
  imports: [
    MatTabsModule,
    LoginComponent,
    CreateFormComponent,
    EditFormComponent,
    ManageFormComponent,
    TrashListComponent,
    CategoryManagerComponent,
  ],
  templateUrl: './app.component.html',
})
export class AppComponent {
  readonly auth = inject(AuthService);
  readonly store = inject(NewsStore);

  private editForm = viewChild(EditFormComponent);
  activeTab = 0;

  constructor() {
    // Chargement à la connexion d'un admin ; on vide tout à la déconnexion.
    effect(() => {
      const isAdmin = this.auth.isAdmin();
      untracked(() => (isAdmin ? this.store.load() : this.store.reset()));
    });
  }

  openEditor(id: number): void {
    if (this.editForm()?.select(id)) {
      this.activeTab = EDIT_TAB;
    }
  }
}
