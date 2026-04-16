import { Component, signal, computed, inject, OnInit, OnDestroy, effect, HostListener } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { FileService } from './file.service';
import { UploadZoneComponent } from './upload-zone.component';
import { FileListComponent } from './file-list.component';
import { FilePreviewComponent } from './file-preview.component';
import { ContextMenuComponent, CtxMenuState } from './context-menu.component';
import { ShareDialogComponent } from './share-dialog.component';
import { ScanBadgeComponent } from './scan-badge.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal.component';
import { FileThumbnailComponent } from '../../shared/components/file-thumbnail.component';
import { FileInfo, FolderInfo } from '../../shared/models';
import { SSEService } from '../../shared/services/sse.service';
import { SearchService } from '../../shared/services/search.service';

@Component({
  selector: 'app-file-explorer',
  standalone: true,
  imports: [FormsModule, UploadZoneComponent, FileListComponent, FilePreviewComponent, ContextMenuComponent, ShareDialogComponent, ScanBadgeComponent, ConfirmModalComponent, FileThumbnailComponent],
  template: `
    <div class="animate-fade-in"
         (dragover)="onPageDragOver($event)"
         (dragleave)="onPageDragLeave($event)"
         (drop)="onPageDrop($event)">

      <!-- Full-page drag overlay (only for external file drops) -->
      @if (pageDragging()) {
        <div class="drop-overlay">
          <div class="text-center">
            <div class="w-20 h-20 mx-auto rounded-3xl bg-vault-500/10 border-2 border-dashed border-vault-500/40 flex items-center justify-center mb-4">
              <svg class="w-10 h-10 text-vault-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"/>
              </svg>
            </div>
            <p class="text-lg font-semibold text-white">Suelta archivos para subir</p>
            <p class="text-sm text-[#555] mt-1">Los archivos se subirán a la carpeta actual</p>
          </div>
        </div>
      }

      <!-- Content wrapper with detail-panel margin -->
      <div class="transition-all duration-200" [class]="detailFile() ? 'lg:mr-[400px]' : ''">

        <!-- Breadcrumb -->
        <div class="flex items-center gap-1.5 mb-4 text-[13px]">
          <button (click)="navigateToFolder(null)"
                  class="text-[#666] hover:text-white transition-colors"
                  [class.text-white]="!currentFolderId()"
                  [class.!text-vault-400]="dropTargetFolderId() === 'root'"
                  (dragover)="onFolderDragOver($event, 'root')"
                  (dragleave)="dropTargetFolderId.set(null)"
                  (drop)="onFolderDrop($event, null)">
            Archivos
          </button>
          @for (crumb of breadcrumbs(); track crumb.id) {
            <svg class="w-3.5 h-3.5 text-[#333]" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5"/>
            </svg>
            <button (click)="navigateToFolder(crumb.id)"
                    class="text-[#666] hover:text-white transition-colors truncate max-w-[120px]"
                    [class.!text-vault-400]="dropTargetFolderId() === crumb.id"
                    (dragover)="onFolderDragOver($event, crumb.id)"
                    (dragleave)="dropTargetFolderId.set(null)"
                    (drop)="onFolderDrop($event, crumb.id)">
              {{ crumb.name }}
            </button>
          }
        </div>

        <!-- Toolbar -->
        <div class="flex items-center justify-between mb-6">
          <div class="flex items-center gap-4">
            <h1 class="text-2xl font-semibold text-white tracking-tight">
              {{ currentFolder() ? currentFolder()!.name : 'Archivos' }}
            </h1>
            <span class="text-[13px] text-[#444] mt-1">{{ filteredFiles().length }} elementos</span>
          </div>
          <div class="flex items-center gap-2">
            <!-- Sort -->
            <select (change)="sortBy.set($any($event.target).value)"
                    class="px-3 py-2 rounded-xl text-[12px] text-[#888] bg-[#111] border border-[#1a1a1a] outline-none cursor-pointer">
              <option value="date">Más recientes</option>
              <option value="name">Nombre</option>
              <option value="size">Tamaño</option>
            </select>

            <!-- View toggle -->
            <div class="flex items-center bg-[#111] border border-[#1a1a1a] rounded-xl p-0.5">
              <button (click)="viewMode.set('grid')"
                      class="p-2 rounded-lg transition-all duration-150"
                      [class]="viewMode() === 'grid' ? 'bg-[#1a1a1a] text-white' : 'text-[#555] hover:text-[#888]'">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z"/>
                </svg>
              </button>
              <button (click)="viewMode.set('list')"
                      class="p-2 rounded-lg transition-all duration-150"
                      [class]="viewMode() === 'list' ? 'bg-[#1a1a1a] text-white' : 'text-[#555] hover:text-[#888]'">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"/>
                </svg>
              </button>
            </div>

            <!-- New Folder -->
            <button (click)="showNewFolder.set(true)"
                    class="px-3 py-2 text-[13px] text-[#888] bg-[#111] border border-[#1a1a1a] rounded-xl hover:bg-[#1a1a1a] hover:text-white transition-all flex items-center gap-1.5">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 10.5v6m3-3H9m4.06-7.19l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z"/>
              </svg>
              Nueva Carpeta
            </button>

            <!-- Upload button -->
            <button (click)="showUpload.set(!showUpload())"
                    class="px-4 py-2 text-white text-[13px] font-medium rounded-xl flex items-center gap-2 transition-all duration-200 active:scale-[0.97] btn-primary hover:glow-purple">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/>
              </svg>
              Subir
            </button>
          </div>
        </div>

        <!-- Detail file action bar (buttons at top when a file is open) -->
        @if (detailFile() && selectedIds().size === 0) {
          <div class="mb-4 px-4 py-3 rounded-xl bg-[#111]/80 border border-[#1e1e1e] flex items-center justify-between animate-slide-up backdrop-blur-xl">
            <div class="flex items-center gap-3 min-w-0">
              <app-file-thumbnail [fileId]="detailFile()!.id" [contentType]="detailFile()!.contentType" size="sm" />
              <span class="text-[13px] text-white font-medium truncate max-w-[200px]">{{ detailFile()!.originalName }}</span>
              <app-scan-badge [status]="detailFile()!.scanStatus" />
            </div>
            <div class="flex items-center gap-2">
              @if (isActionable(detailFile()!)) {
                <button (click)="downloadFile(detailFile()!.id)"
                        class="px-3 py-1.5 rounded-lg text-[12px] font-medium text-vault-400 bg-vault-500/10 border border-vault-500/20 hover:bg-vault-500/15 transition-all flex items-center gap-1.5">
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"/>
                  </svg>
                  Descargar
                </button>
                <button (click)="openShareDialog(detailFile()!)"
                        class="px-3 py-1.5 rounded-lg text-[12px] font-medium text-blue-400 bg-blue-500/10 border border-blue-500/20 hover:bg-blue-500/15 transition-all flex items-center gap-1.5">
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z"/>
                  </svg>
                  Compartir
                </button>
              }
              @if (isActionable(detailFile()!)) {
                <button (click)="confirmTrashFile(detailFile()!)"
                      class="px-3 py-1.5 rounded-lg text-[12px] font-medium text-red-400 bg-red-500/10 border border-red-500/20 hover:bg-red-500/15 transition-all flex items-center gap-1.5">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79"/>
                </svg>
                Papelera
              </button>
              }
              <button (click)="closeDetail()" class="px-3 py-1.5 rounded-lg text-[12px] text-[#666] hover:text-white transition-all">
                ✕
              </button>
            </div>
          </div>
        }

        <!-- Selection action bar -->
        @if (selectedIds().size > 0) {
          <div class="mb-4 px-4 py-3 rounded-xl bg-vault-500/5 border border-vault-500/20 flex items-center justify-between animate-slide-up backdrop-blur-xl">
            <span class="text-[13px] text-vault-400 font-medium">{{ selectedIds().size }} seleccionados</span>
            <div class="flex items-center gap-2">
              <button (click)="bulkDownload()"
                      class="px-3 py-1.5 rounded-lg text-[12px] font-medium text-vault-400 bg-vault-500/10 border border-vault-500/20 hover:bg-vault-500/15 transition-all flex items-center gap-1.5">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"/>
                </svg>
                Descargar
              </button>
              @if (selectedIds().size === 1) {
                <button (click)="openShareForSelected()"
                        class="px-3 py-1.5 rounded-lg text-[12px] font-medium text-blue-400 bg-blue-500/10 border border-blue-500/20 hover:bg-blue-500/15 transition-all flex items-center gap-1.5">
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z"/>
                  </svg>
                  Compartir
                </button>
              }
              <button (click)="confirmBulkTrash()"
                      class="px-3 py-1.5 rounded-lg text-[12px] font-medium text-red-400 bg-red-500/10 border border-red-500/20 hover:bg-red-500/15 transition-all flex items-center gap-1.5">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/>
                </svg>
                Mover a Papelera
              </button>
              <button (click)="clearSelection()" class="px-3 py-1.5 rounded-lg text-[12px] text-[#666] hover:text-white transition-all">
                Cancelar
              </button>
            </div>
          </div>
        }

        <!-- Upload Zone -->
        @if (showUpload()) {
          <div class="mb-6">
            <app-upload-zone (fileUploaded)="onFileUploaded()" />
          </div>
        }

        <!-- New Folder Inline -->
        @if (showNewFolder()) {
          <div class="mb-4 flex items-center gap-3 animate-slide-up">
            <div class="w-10 h-10 rounded-xl bg-vault-500/10 flex items-center justify-center shrink-0">
              <svg class="w-5 h-5 text-vault-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 10.5v6m3-3H9m4.06-7.19l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z"/>
              </svg>
            </div>
            <input type="text"
                   [(ngModel)]="newFolderName"
                   (keydown.enter)="createFolder()"
                   (keydown.escape)="showNewFolder.set(false)"
                   placeholder="Nombre de carpeta"
                   class="flex-1 px-4 py-2.5 rounded-xl text-[13px] text-white bg-[#0a0a0a] border border-[#1e1e1e] outline-none focus:border-vault-500/40 placeholder-[#444]" />
            <button (click)="createFolder()"
                    class="px-4 py-2.5 rounded-xl text-[13px] font-medium text-white btn-primary">
              Crear
            </button>
            <button (click)="showNewFolder.set(false)"
                    class="px-3 py-2.5 rounded-xl text-[13px] text-[#666] hover:text-white transition-colors">
              Cancelar
            </button>
          </div>
        }

        <!-- Content area with empty-space context menu -->
        <div (contextmenu)="onEmptySpaceContextMenu($event)">

          <!-- Folders grid -->
          @if (folders().length > 0 && viewMode() === 'grid') {
            <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 mb-4">
              @for (folder of folders(); track folder.id) {
                <div class="file-card group cursor-pointer transition-all"
                     [class.!border-vault-500/40]="dropTargetFolderId() === folder.id"
                     [class.!bg-vault-500/5]="dropTargetFolderId() === folder.id"
                     (dblclick)="navigateToFolder(folder.id)"
                     (contextmenu)="$event.stopPropagation(); $event.preventDefault(); openFolderCtxMenu($event, folder)"
                     (dragover)="onFolderDragOver($event, folder.id)"
                     (dragleave)="dropTargetFolderId.set(null)"
                     (drop)="onFolderDrop($event, folder.id)">
                  <div class="w-12 h-12 mx-auto rounded-xl bg-vault-500/10 flex items-center justify-center mb-3">
                    <svg class="w-6 h-6 text-vault-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z"/>
                    </svg>
                  </div>
                  <p class="text-[13px] font-medium text-white truncate text-center">{{ folder.name }}</p>
                </div>
              }
            </div>
          }

          <!-- Folders in list view -->
          @if (folders().length > 0 && viewMode() === 'list') {
            <div class="dark-card-static overflow-x-auto mb-4">
              <table class="w-full">
                <tbody class="divide-y divide-[#111]">
                  @for (folder of folders(); track folder.id) {
                    <tr class="hover:bg-[#111] transition-colors duration-150 cursor-pointer"
                        [class.!bg-vault-500/5]="dropTargetFolderId() === folder.id"
                        (dblclick)="navigateToFolder(folder.id)"
                        (contextmenu)="$event.stopPropagation(); $event.preventDefault(); openFolderCtxMenu($event, folder)"
                        (dragover)="onFolderDragOver($event, folder.id)"
                        (dragleave)="dropTargetFolderId.set(null)"
                        (drop)="onFolderDrop($event, folder.id)">
                      <td class="px-4 py-3.5">
                        <div class="flex items-center gap-3">
                          <div class="w-9 h-9 rounded-xl bg-vault-500/10 flex items-center justify-center shrink-0">
                            <svg class="w-5 h-5 text-vault-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                              <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z"/>
                            </svg>
                          </div>
                          <span class="text-[13px] font-medium text-white">{{ folder.name }}</span>
                        </div>
                      </td>
                      <td class="px-4 py-3.5 text-[12px] text-[#555]">Carpeta</td>
                      <td class="px-4 py-3.5 text-[13px] text-[#555]">—</td>
                      <td class="px-4 py-3.5 text-[13px] text-[#555]">{{ formatDate(folder.createdAt) }}</td>
                      <td></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }

          <!-- Grid View -->
          @if (viewMode() === 'grid') {
            @if (filteredFiles().length === 0 && folders().length === 0) {
              <div class="text-center py-20">
                <div class="w-16 h-16 mx-auto rounded-2xl bg-[#111] flex items-center justify-center mb-5">
                  <svg class="w-7 h-7 text-[#333]" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"/>
                  </svg>
                </div>
                <p class="text-[15px] text-[#555] font-medium">No se encontraron archivos</p>
                <p class="text-sm text-[#333] mt-1">{{ searchService.query() ? 'Intenta una búsqueda diferente' : 'Sube tu primer archivo' }}</p>
              </div>
            } @else {
              <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                @for (file of filteredFiles(); track file.id) {
                  <div class="file-card group"
                       [class.selected]="selectedIds().has(file.id)"
                       draggable="true"
                       (dragstart)="onFileDragStart($event, file)"
                       (click)="onFileClick(file, $event)"
                       (contextmenu)="$event.stopPropagation(); onContextMenu($event, file)">
                    <!-- Checkbox + Scan Badge -->
                    <div class="flex items-center justify-between mb-3">
                      <input type="checkbox"
                             class="checkbox-vault"
                             [checked]="selectedIds().has(file.id)"
                             (click)="$event.stopPropagation()"
                             (change)="toggleSelect(file.id)"
                             [class]="selectedIds().size > 0 ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'" />
                      <app-scan-badge [status]="file.scanStatus" />
                    </div>
                    <!-- Thumbnail / Icon -->
                    <app-file-thumbnail [fileId]="file.id" [contentType]="file.contentType" size="card" />
                    <!-- Info -->
                    <p class="text-[13px] font-medium text-white truncate text-center mt-3">{{ file.originalName }}</p>
                    <p class="text-[11px] text-[#555] text-center mt-1">{{ formatSize(file.sizeBytes) }}</p>
                  </div>
                }
              </div>
            }
          }

          <!-- List View -->
          @if (viewMode() === 'list') {
            <app-file-list
              [files]="filteredFiles()"
              [selectedIds]="selectedIds()"
              (fileDeleted)="loadFiles()"
              (fileDownloaded)="downloadFile($event)"
              (fileClicked)="onFileClickFromList($event)"
              (fileSelected)="toggleSelect($event)"
              (fileContextMenu)="openCtxMenu($event)" />
          }
        </div>
      </div>

      <!-- Detail Panel (outside margin wrapper, fixed positioned) -->
      @if (detailFile(); as file) {
        <div class="fixed inset-0 bg-black/50 backdrop-blur-sm z-30 lg:hidden" (click)="closeDetail()"></div>

        <div class="fixed top-14 right-0 w-full sm:w-[400px] h-[calc(100vh-3.5rem)] bg-[#0a0a0a]/95 backdrop-blur-xl border-l border-[#1a1a1a] z-30 animate-slide-in-right flex flex-col">
          <div class="px-6 py-4 border-b border-[#1a1a1a] flex items-center justify-between shrink-0">
            <h3 class="text-[14px] font-semibold text-white truncate pr-4">{{ file.originalName }}</h3>
            <button (click)="closeDetail()"
                    class="p-1.5 rounded-lg text-[#555] hover:text-white hover:bg-[#1a1a1a] transition-all shrink-0">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>
          </div>

          <div class="flex-1 overflow-y-auto px-6 py-6">
            <div class="w-full rounded-2xl bg-[#111] border border-[#1a1a1a] flex items-center justify-center mb-6 overflow-hidden"
                 [class]="previewAspect(file.contentType)">
              <app-file-preview
                [blobUrl]="previewUrl()"
                [contentType]="file.contentType" />
            </div>

            <div class="space-y-4">
              <div>
                <p class="text-[11px] text-[#444] uppercase tracking-wider mb-1">Nombre del archivo</p>
                <p class="text-[13px] text-white break-all">{{ file.originalName }}</p>
              </div>
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <p class="text-[11px] text-[#444] uppercase tracking-wider mb-1">Tamaño</p>
                  <p class="text-[13px] text-[#888]">{{ formatSize(file.sizeBytes) }}</p>
                </div>
                <div>
                  <p class="text-[11px] text-[#444] uppercase tracking-wider mb-1">Tipo</p>
                  <p class="text-[13px] text-[#888] font-mono break-all">{{ file.contentType }}</p>
                </div>
              </div>
              <div>
                <p class="text-[11px] text-[#444] uppercase tracking-wider mb-1">Subido</p>
                <p class="text-[13px] text-[#888]">{{ formatDate(file.createdAt) }}</p>
              </div>

              <!-- Antivirus Scan Report -->
              <div>
                <p class="text-[11px] text-[#444] uppercase tracking-wider mb-2">Escaneo de Seguridad</p>
                <div class="px-3 py-2.5 rounded-xl border flex items-center gap-3"
                     [class]="file.scanStatus === 'CLEAN' ? 'bg-emerald-500/5 border-emerald-500/20' :
                              file.scanStatus === 'INFECTED' ? 'bg-red-500/5 border-red-500/20' :
                              'bg-[#111] border-[#1e1e1e]'">
                  @switch (file.scanStatus) {
                    @case ('CLEAN') {
                      <div class="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0">
                        <svg class="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"/>
                        </svg>
                      </div>
                      <div>
                        <p class="text-[13px] text-emerald-400 font-medium">Archivo Limpio</p>
                        <p class="text-[11px] text-emerald-500/60">Sin amenazas detectadas — seguro</p>
                      </div>
                    }
                    @case ('INFECTED') {
                      <div class="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center shrink-0">
                        <svg class="w-4 h-4 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"/>
                        </svg>
                      </div>
                      <div>
                        <p class="text-[13px] text-red-400 font-medium">Amenaza Detectada</p>
                        <p class="text-[11px] text-red-500/60">Este archivo puede ser dañino</p>
                      </div>
                    }
                    @case ('SCANNING') {
                      <div class="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0">
                        <svg class="w-4 h-4 text-blue-400 animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3"/>
                          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                        </svg>
                      </div>
                      <div>
                        <p class="text-[13px] text-blue-400 font-medium">Escaneando...</p>
                        <p class="text-[11px] text-blue-500/60">Análisis antivirus en progreso</p>
                      </div>
                    }
                    @default {
                      <div class="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0">
                        <svg class="w-4 h-4 text-amber-400 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"/>
                        </svg>
                      </div>
                      <div>
                        <p class="text-[13px] text-amber-400 font-medium">Pendiente</p>
                        <p class="text-[11px] text-amber-500/60">Esperando escaneo antivirus</p>
                      </div>
                    }
                  }
                </div>
              </div>
            </div>
          </div>

          <div class="px-6 py-4 border-t border-[#1a1a1a] shrink-0 flex gap-2">
            @if (file.scanStatus === 'INFECTED') {
              <div class="flex-1 py-2.5 rounded-xl text-[13px] font-medium text-red-400 bg-red-500/10 border border-red-500/20 text-center flex items-center justify-center gap-2">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"/>
                </svg>
                Archivo bloqueado — amenaza detectada
              </div>
              <button (click)="confirmTrashFile(file)"
                      class="px-4 py-2.5 rounded-xl text-[13px] font-medium text-white bg-red-600 hover:bg-red-500 transition-all">
                Eliminar
              </button>
            } @else if (file.scanStatus === 'PENDING' || file.scanStatus === 'SCANNING') {
              <div class="flex-1 py-2.5 rounded-xl text-[13px] font-medium text-amber-400 bg-amber-500/10 border border-amber-500/20 text-center flex items-center justify-center gap-2">
                <svg class="w-4 h-4 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
                Pendiente de escaneo — acciones bloqueadas
              </div>
            } @else {
              <button (click)="downloadFile(file.id)"
                      class="flex-1 py-2.5 rounded-xl text-[13px] font-medium text-white btn-primary text-center">
                Descargar
              </button>
              <button (click)="openShareDialog(file)"
                      class="px-4 py-2.5 rounded-xl text-[13px] font-medium text-blue-400 bg-blue-500/10 border border-blue-500/20 hover:bg-blue-500/15 transition-all">
                Compartir
              </button>
              <button (click)="confirmTrashFile(file)"
                      class="px-4 py-2.5 rounded-xl text-[13px] font-medium text-red-400 bg-red-500/10 border border-red-500/20 hover:bg-red-500/15 transition-all">
                Papelera
              </button>
            }
          </div>
        </div>
      }
    </div>

    <!-- Context menu (right-click on a file) -->
    @if (ctxMenu()) {
      <app-context-menu
        [state]="ctxMenu()!"
        (download)="downloadFile($event.id); ctxMenu.set(null)"
        (share)="openShareDialog($event); ctxMenu.set(null)"
        (trash)="confirmTrashFile($event); ctxMenu.set(null)"
        (close)="ctxMenu.set(null)" />
    }

    <!-- Empty space context menu (right-click on background) -->
    @if (emptySpaceCtxMenu()) {
      <div class="fixed inset-0 z-40" (click)="emptySpaceCtxMenu.set(null)" (contextmenu)="$event.preventDefault(); emptySpaceCtxMenu.set(null)"></div>
      <div class="fixed z-50 py-1.5 rounded-xl bg-[#161616]/80 border border-[#252525] shadow-2xl min-w-[180px] animate-fade-in backdrop-blur-xl"
           [style.left.px]="emptySpaceCtxMenu()!.x"
           [style.top.px]="emptySpaceCtxMenu()!.y"
           (click)="$event.stopPropagation()"
           (contextmenu)="$event.preventDefault()">
        <button (click)="showNewFolder.set(true); emptySpaceCtxMenu.set(null)"
                class="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-[#ccc] hover:bg-[#1e1e1e] hover:text-white transition-colors text-left">
          <svg class="w-4 h-4 text-vault-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 10.5v6m3-3H9m4.06-7.19l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z"/>
          </svg>
          Nueva Carpeta
        </button>
        <button (click)="showUpload.set(true); emptySpaceCtxMenu.set(null)"
                class="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-[#ccc] hover:bg-[#1e1e1e] hover:text-white transition-colors text-left">
          <svg class="w-4 h-4 text-blue-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"/>
          </svg>
          Subir Archivos
        </button>
        <div class="border-t border-[#1e1e1e] my-1"></div>
        <button (click)="viewMode.set(viewMode() === 'grid' ? 'list' : 'grid'); emptySpaceCtxMenu.set(null)"
                class="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-[#ccc] hover:bg-[#1e1e1e] hover:text-white transition-colors text-left">
          <svg class="w-4 h-4 text-[#888] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6z"/>
          </svg>
          {{ viewMode() === 'grid' ? 'Vista Lista' : 'Vista Cuadrícula' }}
        </button>
      </div>
    }

    <!-- Share dialog -->
    @if (shareFile()) {
      <app-share-dialog
        [file]="shareFile()!"
        (close)="shareFile.set(null)" />
    }

    <!-- Delete confirmation modal -->
    @if (deleteModal()) {
      <app-confirm-modal
        [title]="deleteModal()!.title"
        [message]="deleteModal()!.message"
        [confirmText]="'Mover a Papelera'"
        [variant]="'danger'"
        (confirm)="executeTrash()"
        (cancel)="deleteModal.set(null)" />
    }

    <!-- Folder context menu -->
    @if (folderCtxMenu()) {
      <div class="fixed inset-0 z-40" (click)="folderCtxMenu.set(null)" (contextmenu)="$event.preventDefault(); folderCtxMenu.set(null)"></div>
      <div class="fixed z-50 py-1.5 rounded-xl bg-[#161616]/80 border border-[#252525] shadow-2xl min-w-[180px] animate-fade-in backdrop-blur-xl"
           [style.left.px]="folderCtxMenu()!.x"
           [style.top.px]="folderCtxMenu()!.y"
           (click)="$event.stopPropagation()"
           (contextmenu)="$event.preventDefault()">
        <div class="px-3 pb-1.5 mb-1 border-b border-[#1e1e1e]">
          <p class="text-[11px] text-[#555] truncate max-w-[200px]">📁 {{ folderCtxMenu()!.folder.name }}</p>
        </div>
        <button (click)="navigateToFolder(folderCtxMenu()!.folder.id); folderCtxMenu.set(null)"
                class="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-[#ccc] hover:bg-[#1e1e1e] hover:text-white transition-colors text-left">
          <svg class="w-4 h-4 text-vault-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 9.776c.112-.017.227-.026.344-.026h15.812c.117 0 .232.009.344.026m-16.5 0a2.25 2.25 0 00-1.883 2.542l.857 6a2.25 2.25 0 002.227 1.932H19.05a2.25 2.25 0 002.227-1.932l.857-6a2.25 2.25 0 00-1.883-2.542m-16.5 0V6A2.25 2.25 0 016 3.75h3.879a1.5 1.5 0 011.06.44l2.122 2.12a1.5 1.5 0 001.06.44H18A2.25 2.25 0 0120.25 9v.776"/>
          </svg>
          Abrir
        </button>
        <button (click)="startRenameFolder(folderCtxMenu()!.folder); folderCtxMenu.set(null)"
                class="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-[#ccc] hover:bg-[#1e1e1e] hover:text-white transition-colors text-left">
          <svg class="w-4 h-4 text-[#888] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"/>
          </svg>
          Renombrar
        </button>
        <div class="border-t border-[#1e1e1e] my-1"></div>
        <button (click)="confirmDeleteFolder(folderCtxMenu()!.folder); folderCtxMenu.set(null)"
                class="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-red-400 hover:bg-red-500/10 transition-colors text-left">
          <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79"/>
          </svg>
          Eliminar Carpeta
        </button>
      </div>
    }

    <!-- Rename folder modal -->
    @if (renamingFolder()) {
      <div class="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center animate-fade-in" (click)="renamingFolder.set(null)">
        <div class="bg-[#111]/95 backdrop-blur-xl border border-[#1e1e1e] rounded-2xl w-full max-w-md mx-4 shadow-2xl p-6" (click)="$event.stopPropagation()">
          <h3 class="text-[15px] font-semibold text-white mb-4">Renombrar carpeta</h3>
          <input type="text"
                 [(ngModel)]="renameFolderName"
                 (keydown.enter)="doRenameFolder()"
                 class="w-full px-4 py-2.5 rounded-xl text-[13px] text-white bg-[#0a0a0a] border border-[#1e1e1e] outline-none focus:border-vault-500/40 mb-4" />
          <div class="flex justify-end gap-2">
            <button (click)="renamingFolder.set(null)" class="px-4 py-2.5 rounded-xl text-[13px] text-[#888] hover:text-white transition-all">Cancelar</button>
            <button (click)="doRenameFolder()" class="px-4 py-2.5 rounded-xl text-[13px] font-medium text-white btn-primary">Renombrar</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class FileExplorerComponent implements OnInit, OnDestroy {
  allFiles = signal<FileInfo[]>([]);
  folders = signal<FolderInfo[]>([]);
  breadcrumbs = signal<FolderInfo[]>([]);
  currentFolder = signal<FolderInfo | null>(null);
  currentFolderId = signal<string | null>(null);
  totalSize = signal(0);
  showUpload = signal(false);
  showNewFolder = signal(false);
  newFolderName = '';
  viewMode = signal<'grid' | 'list'>((localStorage.getItem('vaultflow_viewMode') as 'grid' | 'list') || 'grid');
  sortBy = signal(localStorage.getItem('vaultflow_sortBy') || 'date');
  selectedIds = signal<Set<string>>(new Set());
  detailFile = signal<FileInfo | null>(null);
  previewUrl = signal<string | null>(null);
  pageDragging = signal(false);
  ctxMenu = signal<CtxMenuState | null>(null);
  folderCtxMenu = signal<{ folder: FolderInfo; x: number; y: number } | null>(null);
  shareFile = signal<FileInfo | null>(null);
  deleteModal = signal<{ title: string; message: string; ids: string[]; type: 'file' | 'folder'; folderId?: string } | null>(null);
  renamingFolder = signal<FolderInfo | null>(null);
  renameFolderName = '';
  dropTargetFolderId = signal<string | null>(null);
  emptySpaceCtxMenu = signal<{ x: number; y: number } | null>(null);
  private draggedFileId: string | null = null;
  private lastSseCount = 0;
  private pollTimer: ReturnType<typeof setInterval> | null = null;

  private readonly fileService = inject(FileService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly sseService = inject(SSEService);
  readonly searchService = inject(SearchService);

  constructor() {
    // Persist view preferences
    effect(() => { localStorage.setItem('vaultflow_viewMode', this.viewMode()); });
    effect(() => { localStorage.setItem('vaultflow_sortBy', this.sortBy()); });

    effect(() => {
      const events = this.sseService.fileEvents();
      if (events.length > this.lastSseCount) {
        const latest = events[events.length - 1];
        this.lastSseCount = events.length;
        this.loadFiles();
        const detail = this.detailFile();
        if (detail && latest.fileId === detail.id) {
          this.fileService.getInfo(detail.id).subscribe(f => {
            this.detailFile.set(f);
            this.loadPreview(f);
          });
        }
      }
    });
  }

  /** Check if a file can be downloaded/shared/deleted */
  isActionable(file: FileInfo): boolean {
    return file.scanStatus === 'CLEAN';
  }

  private startPollingPending(): void {
    this.stopPollingPending();
    const hasPending = this.allFiles().some(f => f.scanStatus === 'PENDING' || f.scanStatus === 'SCANNING');
    if (hasPending) {
      this.pollTimer = setInterval(() => this.loadFiles(), 5000);
    }
  }

  private stopPollingPending(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  filteredFiles = computed(() => {
    let files = this.allFiles();
    const query = this.searchService.query().toLowerCase();
    if (query) files = files.filter(f => f.originalName.toLowerCase().includes(query));
    const sort = this.sortBy();
    files = [...files].sort((a, b) => {
      if (sort === 'name') return a.originalName.localeCompare(b.originalName);
      if (sort === 'size') return b.sizeBytes - a.sizeBytes;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    return files;
  });

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const folderId = params.get('folderId');
      this.currentFolderId.set(folderId);
      if (folderId) {
        this.fileService.getFolder(folderId).subscribe(f => this.currentFolder.set(f));
        this.buildBreadcrumbs(folderId);
      } else {
        this.currentFolder.set(null);
        this.breadcrumbs.set([]);
      }
      this.loadFiles();
      this.loadFolders();
    });
  }

  loadFiles(): void {
    const folderId = this.currentFolderId();
    this.fileService.list(folderId ?? undefined).subscribe(files => {
      this.allFiles.set(files);
      this.totalSize.set(files.reduce((sum, f) => sum + f.sizeBytes, 0));
      this.startPollingPending();
    });
  }

  loadFolders(): void {
    const parentId = this.currentFolderId();
    this.fileService.listFolders(parentId ?? undefined).subscribe(folders => {
      this.folders.set(folders);
    });
  }

  navigateToFolder(folderId: string | null): void {
    if (folderId) {
      this.router.navigate(['/files/folder', folderId]);
    } else {
      this.router.navigate(['/files']);
    }
  }

  private buildBreadcrumbs(folderId: string): void {
    const crumbs: FolderInfo[] = [];
    const loadCrumb = (id: string) => {
      this.fileService.getFolder(id).subscribe(f => {
        crumbs.unshift(f);
        if (f.parentId) {
          loadCrumb(f.parentId);
        } else {
          this.breadcrumbs.set(crumbs);
        }
      });
    };
    loadCrumb(folderId);
  }

  createFolder(): void {
    if (!this.newFolderName.trim()) return;
    this.fileService.createFolder(this.newFolderName.trim(), this.currentFolderId() ?? undefined).subscribe(() => {
      this.newFolderName = '';
      this.showNewFolder.set(false);
      this.loadFolders();
    });
  }

  startRenameFolder(folder: FolderInfo): void {
    this.renamingFolder.set(folder);
    this.renameFolderName = folder.name;
  }

  doRenameFolder(): void {
    const folder = this.renamingFolder();
    if (!folder || !this.renameFolderName.trim()) return;
    this.fileService.renameFolder(folder.id, this.renameFolderName.trim()).subscribe(() => {
      this.renamingFolder.set(null);
      this.loadFolders();
    });
  }

  confirmDeleteFolder(folder: FolderInfo): void {
    this.deleteModal.set({
      title: 'Eliminar carpeta',
      message: `"${folder.name}" y todo su contenido se moverán a la papelera. Esta acción no se puede deshacer fácilmente.`,
      ids: [],
      type: 'folder',
      folderId: folder.id,
    });
  }

  // ── Context menu ──

  @HostListener('document:contextmenu', ['$event'])
  onDocCtx(event: MouseEvent): void {
    if (this.ctxMenu() || this.folderCtxMenu() || this.emptySpaceCtxMenu()) {
      event.preventDefault();
    }
  }

  @HostListener('document:dragend')
  onDocDragEnd(): void {
    this.draggedFileId = null;
    this.pageDragging.set(false);
    this.dropTargetFolderId.set(null);
  }

  onContextMenu(event: MouseEvent, file: FileInfo): void {
    event.preventDefault();
    event.stopPropagation();
    this.emptySpaceCtxMenu.set(null);
    this.ctxMenu.set({ file, x: event.clientX, y: event.clientY });
  }

  onEmptySpaceContextMenu(event: MouseEvent): void {
    event.preventDefault();
    this.ctxMenu.set(null);
    this.folderCtxMenu.set(null);
    this.emptySpaceCtxMenu.set({ x: event.clientX, y: event.clientY });
  }

  openCtxMenu(eventOrState: MouseEvent | CtxMenuState, file?: FileInfo): void {
    if (eventOrState instanceof MouseEvent) {
      eventOrState.preventDefault();
      this.ctxMenu.set({ file: file!, x: eventOrState.clientX, y: eventOrState.clientY });
    } else {
      this.ctxMenu.set(eventOrState);
    }
  }

  openFolderCtxMenu(event: MouseEvent, folder: FolderInfo): void {
    event.preventDefault();
    event.stopPropagation();
    this.folderCtxMenu.set({ folder, x: event.clientX, y: event.clientY });
  }

  // ── File click ──

  onFileClickFromList(file: FileInfo): void {
    this.openDetail(file);
  }

  onFileClick(file: FileInfo, event: Event): void {
    if ((event.target as HTMLElement).closest('input[type="checkbox"]')) return;
    this.openDetail(file);
  }

  closeDetail(): void {
    this.revokePreview();
    this.detailFile.set(null);
  }

  private openDetail(file: FileInfo): void {
    this.revokePreview();
    this.detailFile.set(file);
    this.loadPreview(file);
  }

  private loadPreview(file: FileInfo): void {
    this.revokePreview();
    const ct = file.contentType ?? '';
    const previewable = ct.startsWith('image/') || ct.startsWith('video/') || ct.startsWith('audio/') || ct.includes('pdf');
    if (previewable) {
      this.fileService.download(file.id).subscribe(blob => {
        this.revokePreview();
        this.previewUrl.set(URL.createObjectURL(blob));
      });
    } else {
      this.previewUrl.set(null);
    }
  }

  private revokePreview(): void {
    const url = this.previewUrl();
    if (url) {
      URL.revokeObjectURL(url);
      this.previewUrl.set(null);
    }
  }

  previewAspect(contentType: string): string {
    if (!contentType) return 'aspect-square';
    if (contentType.startsWith('video/')) return 'aspect-video';
    if (contentType.startsWith('audio/')) return 'h-40';
    if (contentType.includes('pdf')) return 'h-[500px]';
    return 'aspect-square';
  }

  ngOnDestroy(): void {
    this.revokePreview();
    this.stopPollingPending();
  }

  toggleSelect(fileId: string): void {
    this.selectedIds.update(prev => {
      const next = new Set(prev);
      next.has(fileId) ? next.delete(fileId) : next.add(fileId);
      return next;
    });
  }

  clearSelection(): void {
    this.selectedIds.set(new Set());
  }

  // ── Trash logic (with confirm modal) ──

  confirmTrashFile(file: FileInfo): void {
    this.deleteModal.set({
      title: 'Mover a papelera',
      message: `"${file.originalName}" se moverá a la papelera. Puedes restaurarlo desde la página de Papelera.`,
      ids: [file.id],
      type: 'file',
    });
  }

  confirmBulkTrash(): void {
    const count = this.selectedIds().size;
    this.deleteModal.set({
      title: 'Mover a papelera',
      message: `${count} archivo${count > 1 ? 's' : ''} se moverán a la papelera. Puedes restaurarlos desde la página de Papelera.`,
      ids: Array.from(this.selectedIds()),
      type: 'file',
    });
  }

  executeTrash(): void {
    const modal = this.deleteModal();
    if (!modal) return;

    if (modal.type === 'folder' && modal.folderId) {
      this.fileService.deleteFolder(modal.folderId).subscribe(() => {
        this.deleteModal.set(null);
        this.loadFolders();
        this.loadFiles();
      });
    } else {
      const ids = modal.ids;
      let completed = 0;
      for (const id of ids) {
        this.fileService.delete(id).subscribe(() => {
          completed++;
          if (completed === ids.length) {
            this.deleteModal.set(null);
            this.selectedIds.set(new Set());
            if (this.detailFile() && ids.includes(this.detailFile()!.id)) {
              this.closeDetail();
            }
            this.loadFiles();
          }
        });
      }
    }
  }

  // ── Share ──

  openShareDialog(file: FileInfo): void {
    this.shareFile.set(file);
  }

  openShareForSelected(): void {
    const id = Array.from(this.selectedIds())[0];
    const file = this.allFiles().find(f => f.id === id);
    if (file) this.shareFile.set(file);
  }

  // ── Drag files to folders ──

  onFileDragStart(event: DragEvent, file: FileInfo): void {
    this.draggedFileId = file.id;
    event.dataTransfer?.setData('text/plain', file.id);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  }

  onFolderDragOver(event: DragEvent, folderId: string): void {
    event.preventDefault();
    event.stopPropagation();
    // Don't allow dropping into the current folder
    if (folderId !== 'root' && folderId === this.currentFolderId()) return;
    if (folderId === 'root' && !this.currentFolderId()) return;

    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    this.dropTargetFolderId.set(folderId);
  }

  onFolderDrop(event: DragEvent, folderId: string | null): void {
    event.preventDefault();
    event.stopPropagation();
    this.dropTargetFolderId.set(null);
    // Don't allow dropping into the current folder
    if (folderId === this.currentFolderId()) return;

    const fileId = this.draggedFileId || event.dataTransfer?.getData('text/plain');
    if (fileId) {
      this.fileService.moveFile(fileId, folderId).subscribe(() => {
        this.draggedFileId = null;
        this.loadFiles();
      });
    }
  }

  // ── Download ──

  bulkDownload(): void {
    const ids = Array.from(this.selectedIds());
    ids.forEach(id => this.downloadFile(id));
    this.clearSelection();
  }

  onFileUploaded(): void {
    this.loadFiles();
    this.showUpload.set(false);
  }

  downloadFile(fileId: string): void {
    const file = this.allFiles().find(f => f.id === fileId);
    this.fileService.download(fileId).subscribe(blob => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file?.originalName ?? 'download';
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  // Page-level drag & drop (external files only)
  onPageDragOver(event: DragEvent): void {
    event.preventDefault();
    if (!this.draggedFileId) {
      this.pageDragging.set(true);
    }
  }
  onPageDragLeave(event: DragEvent): void {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    if (event.clientX <= rect.left || event.clientX >= rect.right ||
        event.clientY <= rect.top || event.clientY >= rect.bottom) {
      this.pageDragging.set(false);
    }
  }
  onPageDrop(event: DragEvent): void {
    event.preventDefault();
    this.pageDragging.set(false);
    // Only handle external file drops, not internal file-to-folder moves
    if (this.draggedFileId) {
      this.draggedFileId = null;
      return;
    }
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.uploadDroppedFiles(Array.from(files));
    }
  }

  private uploadDroppedFiles(files: File[]): void {
    let completed = 0;
    for (const file of files) {
      this.fileService.upload(file, this.currentFolderId() ?? undefined).subscribe({
        complete: () => {
          completed++;
          if (completed === files.length) this.loadFiles();
        },
      });
    }
  }

  getFileIcon(contentType: string): string {
    if (!contentType) return '📄';
    if (contentType.startsWith('image/')) return '🖼';
    if (contentType.startsWith('video/')) return '🎬';
    if (contentType.startsWith('audio/')) return '🎵';
    if (contentType.includes('pdf')) return '📕';
    if (contentType.includes('zip') || contentType.includes('rar')) return '📦';
    if (contentType.includes('text')) return '📝';
    return '📄';
  }

  getFileIconBg(contentType: string): string {
    if (!contentType) return 'bg-[#111]';
    if (contentType.startsWith('image/')) return 'bg-pink-500/10';
    if (contentType.startsWith('video/')) return 'bg-purple-500/10';
    if (contentType.startsWith('audio/')) return 'bg-amber-500/10';
    if (contentType.includes('pdf')) return 'bg-red-500/10';
    if (contentType.includes('zip') || contentType.includes('rar')) return 'bg-orange-500/10';
    if (contentType.includes('text')) return 'bg-blue-500/10';
    return 'bg-[#111]';
  }

  formatSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  formatDate(date: string): string {
    return new Date(date).toLocaleDateString('es-ES', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  }
}
