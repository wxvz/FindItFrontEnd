import { Routes } from '@angular/router';
import { ItemList } from './features/pages/item-list/item-list';
import { ItemForm } from './features/pages/item-form/item-form';
import { ItemDetails } from './features/pages/item-details/item-details';
import { Login } from './features/pages/login/login';
import { Register } from './features/pages/register/register';
import { authGuard } from './core/auth/auth-guard';

export const routes: Routes = [
  { path: '', redirectTo: 'items', pathMatch: 'full' },
  { path: 'items', component: ItemList, title: 'Items | FindIt' },
  {
    path: 'items/new',
    component: ItemForm,
    title: 'Report an item | FindIt',
    canActivate: [authGuard],
  },
  {
    path: 'items/:id/edit',
    component: ItemForm,
    title: 'Edit item | FindIt',
    canActivate: [authGuard],
  },
  { path: 'items/:id', component: ItemDetails, title: 'Item details | FindIt' },
  { path: 'login', component: Login, title: 'Log in | FindIt' },
  { path: 'register', component: Register, title: 'Create an account | FindIt' },
  { path: '**', redirectTo: 'items' },
];
