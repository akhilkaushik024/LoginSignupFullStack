import { Injectable } from '@angular/core';
import {
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
  HttpErrorResponse
} from '@angular/common/http';

import { Observable, throwError, from } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';

import { AuthService } from './auth.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {

  private isRefreshing = false;

  constructor(private auth: AuthService) {}

  intercept(
    req: HttpRequest<any>,
    next: HttpHandler
  ): Observable<HttpEvent<any>> {

    const token = sessionStorage.getItem('token');
    const deviceId = this.auth.getDeviceId();

    // ✅ UPDATED: Get tabId from window.name
    const tabId = this.auth.getTabId();

    let authReq = req.clone({
      withCredentials: true,
      setHeaders: {
        'X-Device-Id': deviceId,
        'X-Tab-Id': tabId || ''
      }
    });

    if (token) {
      authReq = authReq.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
          'X-Device-Id': deviceId,
          'X-Tab-Id': tabId || ''
        }
      });
    }

    return next.handle(authReq).pipe(

      catchError((error: HttpErrorResponse) => {

        if (error.status === 401 && !this.isRefreshing) {

          this.isRefreshing = true;

          return from(this.auth.refreshToken()).pipe(

            switchMap((newToken: string) => {

              this.isRefreshing = false;

              sessionStorage.setItem('token', newToken);

              const retryReq = authReq.clone({
                setHeaders: {
                  Authorization: `Bearer ${newToken}`,
                  'X-Device-Id': deviceId,
                  'X-Tab-Id': tabId || ''
                }
              });

              return next.handle(retryReq);
            }),

            catchError(err => {

              this.isRefreshing = false;

              this.auth.forceLogout();

              return throwError(() => err);
            })
          );
        }

        return throwError(() => error);
      })
    );
  }
}