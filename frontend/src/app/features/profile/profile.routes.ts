import { Routes } from '@angular/router';
import { ProfileComponent } from './profile.component';
import { PublicProfileComponent } from './public-profile.component';

export const PROFILE_ROUTES: Routes = [
  { path: '', component: ProfileComponent },
  { path: ':username', component: PublicProfileComponent },
];

