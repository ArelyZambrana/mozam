import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const soloConSesion: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.activo() ? true : inject(Router).createUrlTree(['/login']);
};

export const soloAdmin: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.esAdmin() ? true : inject(Router).createUrlTree(['/']);
};

export const soloSinSesion: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.activo() ? inject(Router).createUrlTree(['/']) : true;
};
