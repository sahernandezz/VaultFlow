import { Component, input, computed, inject } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-file-preview',
  standalone: true,
  host: { class: 'block w-full h-full' },
  template: `
    @switch (mediaType()) {
      @case ('image') {
        <img [src]="blobUrl()" class="w-full h-full object-contain rounded-2xl" alt="Preview" />
      }
      @case ('video') {
        <video [src]="blobUrl()" controls class="w-full h-full rounded-2xl bg-black">
          Your browser does not support video playback.
        </video>
      }
      @case ('audio') {
        <div class="flex flex-col items-center justify-center gap-5 w-full h-full">
          <div class="w-20 h-20 rounded-2xl bg-amber-500/10 flex items-center justify-center">
            <svg class="w-10 h-10 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 9l10.5-3m0 6.553v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 11-.99-3.467l2.31-.66a2.25 2.25 0 001.632-2.163zm0 0V2.25L9 5.25v10.303m0 0v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 01-.99-3.467l2.31-.66A2.25 2.25 0 009 15.553z"/>
            </svg>
          </div>
          <audio [src]="blobUrl()" controls class="w-full max-w-70">
            Your browser does not support audio playback.
          </audio>
        </div>
      }
      @case ('pdf') {
        @if (safeUrl()) {
          <iframe [src]="safeUrl()!"
                  class="w-full h-full rounded-2xl"
                  style="border:none; display:block;"
                  title="PDF Preview">
          </iframe>
        } @else {
          <div class="flex flex-col items-center justify-center gap-3 h-full">
            <div class="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center">
              <svg class="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"/>
              </svg>
            </div>
            <p class="text-[13px] text-[#555]">Cargando vista previa…</p>
          </div>
        }
      }
      @default {
        <div class="flex flex-col items-center justify-center gap-3 h-full">
          <div class="w-16 h-16 rounded-2xl flex items-center justify-center" [class]="iconBg()">
            <svg class="w-8 h-8" [class]="iconSvgColor()" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" [attr.d]="iconPath()"/>
            </svg>
          </div>
          @if (!blobUrl()) {
            <p class="text-[12px] text-[#444]">Vista previa no disponible</p>
          }
        </div>
      }
    }
  `,
})
export class FilePreviewComponent {
  private sanitizer = inject(DomSanitizer);

  blobUrl   = input<string | null>(null);
  contentType = input<string>('');

  safeUrl = computed<SafeResourceUrl | null>(() => {
    const url = this.blobUrl();
    if (!url) return null;
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  });

  mediaType = computed<'image' | 'video' | 'audio' | 'pdf' | 'unknown'>(() => {
    const ct = this.contentType();
    if (!ct) return 'unknown';
    if (ct.startsWith('image/')) return 'image';
    if (ct.startsWith('video/')) return 'video';
    if (ct.startsWith('audio/')) return 'audio';
    if (ct.includes('pdf')) return 'pdf';
    return 'unknown';
  });

  iconPath = computed(() => {
    const ct = this.contentType();
    if (ct?.includes('zip') || ct?.includes('rar') || ct?.includes('7z') || ct?.includes('tar'))
      return 'm20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z';
    if (ct?.includes('text') || ct?.includes('json') || ct?.includes('xml'))
      return 'M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z';
    return 'M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z';
  });

  iconBg = computed(() => {
    const ct = this.contentType();
    if (ct?.includes('zip') || ct?.includes('rar')) return 'bg-orange-500/10';
    if (ct?.includes('text') || ct?.includes('json') || ct?.includes('xml')) return 'bg-blue-500/10';
    return 'bg-[#1a1a1a]';
  });

  iconSvgColor = computed(() => {
    const ct = this.contentType();
    if (ct?.includes('zip') || ct?.includes('rar')) return 'text-orange-400';
    if (ct?.includes('text') || ct?.includes('json') || ct?.includes('xml')) return 'text-blue-400';
    return 'text-[#555]';
  });
}
