import { Component, input, computed, inject, OnInit, signal, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpClient } from '@angular/common/http';

/**
 * Reusable file thumbnail component.
 * - For images: loads and caches a real thumbnail via the download API.
 * - For other types: shows a clean SVG icon with a colored background.
 *
 * Sizes: 'sm' (32px), 'md' (36px), 'lg' (48px), 'card' (full-width, 112px tall).
 */
@Component({
  selector: 'app-file-thumbnail',
  standalone: true,
  template: `
    <div [class]="containerClasses()">
      @if (showThumbnail()) {
        <img [src]="thumbnailUrl()"
             class="w-full h-full object-cover"
             alt="" />
      } @else {
        <svg [class]="iconClasses()" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
          @switch (fileType()) {
            @case ('image') {
              <path stroke-linecap="round" stroke-linejoin="round"
                    d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0 0 22.5 18.75V5.25A2.25 2.25 0 0 0 20.25 3H3.75A2.25 2.25 0 0 0 1.5 5.25v13.5A2.25 2.25 0 0 0 3.75 21Zm16.5-13.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z"/>
            }
            @case ('video') {
              <path stroke-linecap="round" stroke-linejoin="round"
                    d="m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25Z"/>
            }
            @case ('audio') {
              <path stroke-linecap="round" stroke-linejoin="round"
                    d="m9 9 10.5-3m0 6.553v3.75a2.25 2.25 0 0 1-1.632 2.163l-1.32.377a1.803 1.803 0 0 1-.99-3.467l2.31-.66a2.25 2.25 0 0 0 1.632-2.163zm0 0V2.25L9 5.25v10.303m0 0v3.75a2.25 2.25 0 0 1-1.632 2.163l-1.32.377a1.803 1.803 0 0 1-.99-3.467l2.31-.66A2.25 2.25 0 0 0 9 15.553z"/>
            }
            @case ('pdf') {
              <path stroke-linecap="round" stroke-linejoin="round"
                    d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"/>
            }
            @case ('archive') {
              <path stroke-linecap="round" stroke-linejoin="round"
                    d="m20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z"/>
            }
            @case ('text') {
              <path stroke-linecap="round" stroke-linejoin="round"
                    d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"/>
            }
            @default {
              <path stroke-linecap="round" stroke-linejoin="round"
                    d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"/>
            }
          }
        </svg>
      }
    </div>
  `,
})
export class FileThumbnailComponent implements OnInit {
  /** Cache blob URLs across all instances to avoid re-downloading. */
  private static cache = new Map<string, string>();

  fileId = input.required<string>();
  contentType = input<string>('');
  size = input<'sm' | 'md' | 'lg' | 'card'>('md');

  thumbnailUrl = signal<string | null>(null);

  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);

  // ── Computed helpers ──

  showThumbnail = computed(() => this.isImage() && !!this.thumbnailUrl());

  isImage = computed(() => {
    const ct = this.contentType();
    return !!ct && ct.startsWith('image/');
  });

  fileType = computed<'image' | 'video' | 'audio' | 'pdf' | 'archive' | 'text' | 'other'>(() => {
    const ct = this.contentType() ?? '';
    if (ct.startsWith('image/')) return 'image';
    if (ct.startsWith('video/')) return 'video';
    if (ct.startsWith('audio/')) return 'audio';
    if (ct.includes('pdf')) return 'pdf';
    if (ct.includes('zip') || ct.includes('rar') || ct.includes('7z') || ct.includes('tar') || ct.includes('gzip')) return 'archive';
    if (ct.includes('text') || ct.includes('json') || ct.includes('xml') || ct.includes('javascript') || ct.includes('css')) return 'text';
    return 'other';
  });

  iconColor = computed(() => {
    switch (this.fileType()) {
      case 'image':   return 'text-pink-400';
      case 'video':   return 'text-purple-400';
      case 'audio':   return 'text-amber-400';
      case 'pdf':     return 'text-red-400';
      case 'archive': return 'text-orange-400';
      case 'text':    return 'text-blue-400';
      default:        return 'text-[#555]';
    }
  });

  bgClass = computed(() => {
    switch (this.fileType()) {
      case 'image':   return 'bg-pink-500/10';
      case 'video':   return 'bg-purple-500/10';
      case 'audio':   return 'bg-amber-500/10';
      case 'pdf':     return 'bg-red-500/10';
      case 'archive': return 'bg-orange-500/10';
      case 'text':    return 'bg-blue-500/10';
      default:        return 'bg-[#111]';
    }
  });

  containerClasses = computed(() => {
    const s = this.size();
    let sizeClass: string;
    switch (s) {
      case 'sm':   sizeClass = 'w-8 h-8 rounded-lg'; break;
      case 'md':   sizeClass = 'w-9 h-9 rounded-xl'; break;
      case 'lg':   sizeClass = 'w-12 h-12 rounded-xl'; break;
      case 'card': sizeClass = 'w-full h-28 rounded-xl'; break;
    }
    return `${sizeClass} flex items-center justify-center overflow-hidden shrink-0 ${this.bgClass()}`;
  });

  iconClasses = computed(() => {
    const s = this.size();
    let sizeClass: string;
    switch (s) {
      case 'sm':   sizeClass = 'w-4 h-4'; break;
      case 'md':   sizeClass = 'w-5 h-5'; break;
      case 'lg':   sizeClass = 'w-6 h-6'; break;
      case 'card': sizeClass = 'w-8 h-8'; break;
    }
    return `${sizeClass} ${this.iconColor()}`;
  });

  // ── Lifecycle ──

  ngOnInit(): void {
    if (!this.isImage()) return;

    const id = this.fileId();
    const cached = FileThumbnailComponent.cache.get(id);
    if (cached) {
      this.thumbnailUrl.set(cached);
      return;
    }

    this.http
      .get(`/api/files/${id}/download`, { responseType: 'blob' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (blob) => {
          const url = URL.createObjectURL(blob);
          FileThumbnailComponent.cache.set(id, url);
          this.thumbnailUrl.set(url);
        },
      });
  }
}

