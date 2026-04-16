import { Routes } from '@angular/router';
import { FileExplorerComponent } from './file-explorer.component';

export const FILE_ROUTES: Routes = [
  { path: '', component: FileExplorerComponent },
  { path: 'folder/:folderId', component: FileExplorerComponent },
];

