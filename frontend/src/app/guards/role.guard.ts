import { Injectable } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  CanActivate,
  Router
} from '@angular/router';

@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {

  constructor(private router: Router) {}


  private getRoleFromToken(token: string): string | null {

    try {

      const payload = JSON.parse(atob(token.split('.')[1]));

      return payload[
        'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'
      ] || payload['role'] || null;

    } catch {
      return null;
    }
  }

  canActivate(route: ActivatedRouteSnapshot): boolean {

    const expectedRole = route.data['role'];

    const token = sessionStorage.getItem('token');

    if (!token) {
      this.router.navigate(['/login']);
      return false;
    }

    const role = this.getRoleFromToken(token);

    if (role !== expectedRole) {
      this.router.navigate(['/login']);
      return false;
    }

    return true;
  }
}
