import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'UTEQGram',
    loadComponent: () => import('./pages/home/home').then((m) => m.HomePage),
  },
  {
    path: 'nuevo',
    title: 'Nueva publicación · UTEQGram',
    loadComponent: () => import('./pages/new-post/new-post').then((m) => m.NewPostPage),
  },
  {
    path: 'post/:id',
    title: 'Publicación · UTEQGram',
    loadComponent: () => import('./pages/post-detail/post-detail').then((m) => m.PostDetailPage),
  },
  {
    path: 'ayuda',
    title: 'Ayuda · UTEQGram',
    loadComponent: () => import('./pages/help/help').then((m) => m.HelpPage),
  },
  { path: '**', redirectTo: '' },
];
