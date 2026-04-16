import { Component, input, output, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FileInfo, FileShareInfo, UserSearchResult } from '../../shared/models';
import { FileService } from './file.service';
import { FilePreviewComponent } from './file-preview.component';
import { debounceTime, Subject, switchMap, of } from 'rxjs';

@Component({
  selector: 'app-share-dialog',
  standalone: true,
  imports: [FormsModule, FilePreviewComponent],
  template: `
    <div class="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center animate-fade-in" (click)="close.emit()">
      <div class="bg-[#111]/95 backdrop-blur-xl border border-[#1e1e1e] rounded-2xl w-full max-w-lg mx-4 shadow-2xl animate-slide-up"
           (click)="$event.stopPropagation()">
        <!-- Header with preview -->
        <div class="px-6 py-4 border-b border-[#1a1a1a]">
          <div class="flex items-center gap-4">
            <div class="w-14 h-14 rounded-xl bg-[#0a0a0a] border border-[#1e1e1e] flex items-center justify-center overflow-hidden shrink-0">
              <app-file-preview
                [blobUrl]="previewUrl()"
                [contentType]="file().contentType" />
            </div>
            <div class="flex-1 min-w-0">
              <h3 class="text-[15px] font-semibold text-white">Compartir archivo</h3>
              <p class="text-[12px] text-[#555] mt-0.5 truncate">{{ file().originalName }}</p>
              <p class="text-[11px] text-[#444] mt-0.5">{{ formatSize(file().sizeBytes) }}</p>
            </div>
            <button (click)="close.emit()"
                    class="p-1.5 rounded-lg text-[#555] hover:text-white hover:bg-[#1a1a1a] transition-all shrink-0">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>
          </div>
        </div>

        <!-- Search user -->
        <div class="px-6 py-4">
          <label class="text-[11px] text-[#444] uppercase tracking-wider mb-2 block">Compartir con usuario</label>
          <div class="relative">
            <input type="text"
                   [ngModel]="searchQuery()"
                   (ngModelChange)="onSearchChange($event)"
                   placeholder="Buscar por usuario o correo..."
                   class="w-full px-4 py-2.5 rounded-xl text-[13px] text-white bg-[#0a0a0a] border border-[#1e1e1e] outline-none focus:border-vault-500/40 placeholder-[#444]" />

            @if (searchResults().length > 0) {
              <div class="absolute z-10 mt-1 w-full bg-[#161616] border border-[#252525] rounded-xl shadow-xl max-h-48 overflow-y-auto">
                @for (user of searchResults(); track user.id) {
                  <button (click)="selectUser(user)"
                          class="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-[#1e1e1e] transition-colors text-left">
                    <div class="w-8 h-8 rounded-full bg-gradient-to-br from-vault-500 to-vault-700 flex items-center justify-center text-white text-xs font-semibold shrink-0">
                      {{ user.username.charAt(0).toUpperCase() }}
                    </div>
                    <div class="min-w-0">
                      <p class="text-[13px] text-white truncate">{{ user.username }}</p>
                      <p class="text-[11px] text-[#555] truncate">{{ user.email }}</p>
                    </div>
                  </button>
                }
              </div>
            }
          </div>

          <!-- Permission -->
          <div class="mt-4 flex items-center gap-3">
            <label class="text-[11px] text-[#444] uppercase tracking-wider">Permiso</label>
            <select [(ngModel)]="selectedPermission"
                    class="px-3 py-1.5 rounded-lg text-[12px] text-[#888] bg-[#0a0a0a] border border-[#1e1e1e] outline-none cursor-pointer">
              <option value="VIEW">Ver</option>
              <option value="DOWNLOAD">Descargar</option>
            </select>
          </div>

          @if (selectedUser()) {
            <div class="mt-4 flex items-center gap-3 px-3 py-2.5 rounded-xl bg-vault-500/5 border border-vault-500/20">
              <div class="w-8 h-8 rounded-full bg-gradient-to-br from-vault-500 to-vault-700 flex items-center justify-center text-white text-xs font-semibold shrink-0">
                {{ selectedUser()!.username.charAt(0).toUpperCase() }}
              </div>
              <div class="flex-1 min-w-0">
                <p class="text-[13px] text-white">{{ selectedUser()!.username }}</p>
                <p class="text-[11px] text-[#555]">{{ selectedUser()!.email }}</p>
              </div>
              <button (click)="doShare()"
                      [disabled]="sharing()"
                      class="px-3 py-1.5 rounded-lg text-[12px] font-medium text-white btn-primary disabled:opacity-50">
                {{ sharing() ? 'Compartiendo...' : 'Compartir' }}
              </button>
            </div>
          }
        </div>

        <!-- Current shares -->
        <div class="px-6 pb-4">
          <label class="text-[11px] text-[#444] uppercase tracking-wider mb-2 block">Compartido con</label>
          @if (shares().length === 0) {
            <p class="text-[12px] text-[#444] py-4 text-center">No se ha compartido con nadie</p>
          } @else {
            <div class="space-y-1">
              @for (share of shares(); track share.id) {
                <div class="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-[#1a1a1a] transition-colors group">
                  <div class="flex items-center gap-3 min-w-0">
                    <div class="w-7 h-7 rounded-full bg-[#1a1a1a] flex items-center justify-center text-[#666] text-xs font-semibold shrink-0">
                      {{ (share.sharedWithUsername || '?').charAt(0).toUpperCase() }}
                    </div>
                    <span class="text-[13px] text-[#888] truncate">{{ share.sharedWithUsername }}</span>
                    <span class="text-[10px] text-[#444] px-1.5 py-0.5 rounded bg-[#111] border border-[#1e1e1e]">{{ share.permission }}</span>
                  </div>
                  <button (click)="revoke(share)"
                          class="p-1 rounded-lg text-[#444] hover:text-red-400 hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100">
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
                    </svg>
                  </button>
                </div>
              }
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class ShareDialogComponent implements OnInit, OnDestroy {
  file = input.required<FileInfo>();
  close = output<void>();

  searchQuery = signal('');
  searchResults = signal<UserSearchResult[]>([]);
  selectedUser = signal<UserSearchResult | null>(null);
  selectedPermission = 'DOWNLOAD';
  shares = signal<FileShareInfo[]>([]);
  sharing = signal(false);
  previewUrl = signal<string | null>(null);

  private searchSubject = new Subject<string>();
  private readonly fileService = inject(FileService);

  constructor() {
    this.searchSubject.pipe(
      debounceTime(300),
      switchMap(q => q.length >= 2 ? this.fileService.searchUsers(q) : of([]))
    ).subscribe(results => this.searchResults.set(results));
  }

  ngOnInit(): void {
    this.loadShares();
    this.loadPreview();
  }

  ngOnDestroy(): void {
    const url = this.previewUrl();
    if (url) URL.revokeObjectURL(url);
  }

  private loadPreview(): void {
    const f = this.file();
    const ct = f.contentType ?? '';
    const previewable = ct.startsWith('image/') || ct.startsWith('video/') || ct.startsWith('audio/') || ct.includes('pdf');
    if (previewable) {
      this.fileService.download(f.id).subscribe(blob => {
        this.previewUrl.set(URL.createObjectURL(blob));
      });
    }
  }

  formatSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.searchSubject.next(value);
  }

  selectUser(user: UserSearchResult): void {
    this.selectedUser.set(user);
    this.searchQuery.set('');
    this.searchResults.set([]);
  }

  doShare(): void {
    const user = this.selectedUser();
    if (!user) return;
    this.sharing.set(true);
    this.fileService.shareFile(this.file().id, user.id, this.selectedPermission).subscribe({
      next: () => {
        this.sharing.set(false);
        this.selectedUser.set(null);
        this.loadShares();
      },
      error: () => this.sharing.set(false),
    });
  }

  revoke(share: FileShareInfo): void {
    this.fileService.revokeShare(this.file().id, share.id).subscribe(() => {
      this.loadShares();
    });
  }

  private loadShares(): void {
    this.fileService.listFileShares(this.file().id).subscribe(shares => {
      this.shares.set(shares);
    });
  }
}

