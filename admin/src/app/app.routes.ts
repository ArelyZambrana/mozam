import { Routes } from '@angular/router';
import { ShellComponent } from './layout/shell.component';
import { soloAdmin, soloConSesion, soloSinSesion } from './services/guards';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Ingresar | Administración Mozam',
    canActivate: [soloSinSesion],
    loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: '',
    component: ShellComponent,
    canActivate: [soloConSesion],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Resumen | Administración Mozam',
        loadComponent: () => import('./pages/resumen/resumen.page').then((m) => m.ResumenPage),
      },
      {
        path: 'productos',
        title: 'Productos | Administración Mozam',
        loadComponent: () => import('./pages/productos/productos.page').then((m) => m.ProductosPage),
      },
      {
        path: 'pedidos',
        title: 'Pedidos | Administración Mozam',
        loadComponent: () => import('./pages/pedidos/pedidos.page').then((m) => m.PedidosPage),
      },
      {
        path: 'asistente',
        title: 'Asistente | Administración Mozam',
        loadComponent: () => import('./pages/asistente/asistente.page').then((m) => m.AsistentePage),
      },
      {
        path: 'conversaciones',
        title: 'Conversaciones | Administración Mozam',
        loadComponent: () => import('./pages/conversaciones/conversaciones.page').then((m) => m.ConversacionesPage),
      },
      {
        path: 'usuarios',
        title: 'Usuarios | Administración Mozam',
        canActivate: [soloAdmin],
        loadComponent: () => import('./pages/usuarios/usuarios.page').then((m) => m.UsuariosPage),
      },
      {
        path: 'cuenta',
        title: 'Mi cuenta | Administración Mozam',
        loadComponent: () => import('./pages/cuenta/cuenta.page').then((m) => m.CuentaPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
