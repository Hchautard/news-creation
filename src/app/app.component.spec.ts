import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ToastrService } from 'ngx-toastr';
import { AppComponent } from './app.component';
import News from './models/News';
import { AuthService } from './services/auth.service';
import { DatabaseService } from './services/db.service';
import { StorageService } from './services/storage.service';

const sample = (id: number, patch: Partial<News> = {}): News => ({
  id,
  created_at: '2026-01-01T10:00:00+00:00',
  title: `News ${id}`,
  description: `Description ${id}`,
  content: null,
  date_event: '2026-03-15T00:00:00',
  category: 'Création',
  location: null,
  image: null,
  status: 'published',
  publish_at: null,
  deleted_at: null,
  ...patch,
});

describe('AppComponent (base simulée)', () => {
  let fixture: ComponentFixture<AppComponent>;
  let db: jasmine.SpyObj<DatabaseService>;
  let isAdmin: ReturnType<typeof signal<boolean>>;

  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';
  const settle = async () => {
    await fixture.whenStable();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    db = jasmine.createSpyObj<DatabaseService>('DatabaseService', [
      'listNews', 'createNews', 'updateNews', 'setDeletedAt', 'deleteNews', 'renameCategory',
    ]);
    db.listNews.and.resolveTo([
      sample(1),
      sample(2, { status: 'draft', title: 'Brouillon secret' }),
      sample(3, { deleted_at: '2026-05-01T00:00:00Z', title: 'Jetée' }),
    ]);
    db.createNews.and.callFake(async payload => sample(99, payload));
    isAdmin = signal(true);

    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        { provide: DatabaseService, useValue: db },
        { provide: StorageService, useValue: jasmine.createSpyObj('StorageService', ['validate', 'upload', 'remove']) },
        { provide: ToastrService, useValue: jasmine.createSpyObj('ToastrService', ['success', 'error']) },
        {
          provide: AuthService,
          useValue: {
            ready: signal(true),
            user: signal({ email: 'admin@exemple.fr' }),
            isAdmin,
            signOut: jasmine.createSpy('signOut'),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    await settle();
  });

  it('affiche les onglets en français et le compteur de corbeille', () => {
    const labels = [...fixture.nativeElement.querySelectorAll('[role="tab"]')].map((t: Element) => t.textContent?.trim());
    expect(labels).toEqual(['Créer', 'Modifier', 'Gérer', 'Corbeille (1)', 'Catégories']);
  });

  it('bloque un compte sans rôle admin', async () => {
    isAdmin.set(false);
    await settle();
    expect(text()).toContain("n'a pas le rôle administrateur");
    expect(fixture.nativeElement.querySelector('[role="tab"]')).toBeNull();
  });

  it('« Modifier » depuis la liste ouvre la news dans le formulaire d\'édition', async () => {
    fixture.componentInstance.openEditor(2);
    await settle();
    expect(fixture.componentInstance.activeTab).toBe(1);
    const titles = [...fixture.nativeElement.querySelectorAll('app-edit-form input[formcontrolname="title"]')] as HTMLInputElement[];
    expect(titles[0].value).toBe('Brouillon secret');
  });

  it('crée une news avec les valeurs du formulaire et la date du jour locale', async () => {
    const form = fixture.nativeElement.querySelector('app-create-form') as HTMLElement;
    const type = (selector: string, value: string) => {
      const el = form.querySelector(selector) as HTMLInputElement | HTMLTextAreaElement;
      el.value = value;
      el.dispatchEvent(new Event('input'));
    };
    type('input[formcontrolname="title"]', 'Nouvelle');
    type('textarea[formcontrolname="description"]', 'Résumé');
    fixture.detectChanges();
    (form.querySelector('button[type="submit"]') as HTMLButtonElement).click();
    await settle();

    expect(db.createNews).toHaveBeenCalledTimes(1);
    const payload = db.createNews.calls.mostRecent().args[0];
    expect(payload.title).toBe('Nouvelle');
    expect(payload.content).toBeNull();
    expect(payload.status).toBe('published');
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    expect(payload.date_event).toBe(today);
  });
});
