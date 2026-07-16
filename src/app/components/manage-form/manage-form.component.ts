import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import News from '../../models/News';
import { DatabaseService } from '../../services/db.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-manage-form',
  templateUrl: './manage-form.component.html',
  styleUrls: ['./manage-form.component.css'],
  standalone: true,
  imports: [FormsModule, CommonModule],
})
export class ManageFormComponent implements OnInit {
  toastr = inject(ToastrService);
  isDeleting = false;
  showConfirm = false;
  filterText = '';

  newsList: News[] = [];
  selectedIds = new Set<number>();

  constructor(private database: DatabaseService) {}

  ngOnInit() {
    this.loadNews();
  }

  loadNews() {
    this.database.getNews().then((news) => {
      if (news) {
        this.newsList = news;
      }
    }).catch((error) => {
      console.error(error);
    });
  }

  get filteredNews(): News[] {
    const q = this.filterText.trim().toLowerCase();
    if (!q) return this.newsList;
    return this.newsList.filter(n =>
      n.title.toLowerCase().includes(q) ||
      (n.category ?? '').toLowerCase().includes(q)
    );
  }

  get selectedCount(): number {
    return this.selectedIds.size;
  }

  get allSelected(): boolean {
    const visible = this.filteredNews;
    return visible.length > 0 && visible.every(n => this.selectedIds.has(n.id!));
  }

  toggleSelect(id: number) {
    const next = new Set(this.selectedIds);
    next.has(id) ? next.delete(id) : next.add(id);
    this.selectedIds = next;
    this.showConfirm = false;
  }

  toggleAll() {
    const next = new Set(this.selectedIds);
    if (this.allSelected) {
      this.filteredNews.forEach(n => next.delete(n.id!));
    } else {
      this.filteredNews.forEach(n => next.add(n.id!));
    }
    this.selectedIds = next;
    this.showConfirm = false;
  }

  onDelete() {
    this.showConfirm = true;
  }

  onCancelDelete() {
    this.showConfirm = false;
  }

  onConfirmDelete() {
    if (this.isDeleting) return;

    const ids = [...this.selectedIds];
    this.isDeleting = true;
    this.showConfirm = false;
    this.selectedIds = new Set<number>(); // vide immédiatement → le bouton disparaît du DOM

    this.database.deleteNews(ids).then(() => {
      this.toastr.success(`${ids.length} news supprimée(s)`, 'Succès !');
      this.loadNews();
    }).catch(() => {
      this.toastr.error('La suppression a échoué', 'Erreur !');
      this.selectedIds = new Set(ids); // restaure la sélection si erreur
    }).finally(() => {
      this.isDeleting = false;
    });
  }
}
