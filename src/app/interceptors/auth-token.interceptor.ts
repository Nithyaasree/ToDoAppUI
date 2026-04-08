import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { jwtDecode } from 'jwt-decode';
import { catchError, throwError } from 'rxjs';

interface JwtPayload {
  exp?: number;
}

function clearSessionAndRedirect(): void {
  sessionStorage.removeItem('authToken');
  sessionStorage.removeItem('username');
  sessionStorage.removeItem('email');
  sessionStorage.removeItem('userId');
  sessionStorage.removeItem('successMessage');
  window.location.href = '/login';
}

function isTokenExpired(token: string): boolean {
  try {
    const payload = jwtDecode<JwtPayload>(token);

    if (!payload.exp) {
      return false;
    }

    return payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

export const authTokenInterceptor: HttpInterceptorFn = (request, next) => {
  inject(Router);
  const token = sessionStorage.getItem('authToken');

  if (!token) {
    return next(request);
  }

  if (isTokenExpired(token)) {
    clearSessionAndRedirect();
    return throwError(() => new Error('Session expired'));
  }

  const authorizedRequest = request.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    }
  });

  return next(authorizedRequest).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && (error.status === 401 || error.status === 403)) {
        clearSessionAndRedirect();
      }

      return throwError(() => error);
    })
  );
};