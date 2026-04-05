import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';

import { MaterialModule } from '../material.module';
import { AuthService } from '../auth.service';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MaterialModule,
    RouterModule
  ],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {

  loginForm;
  loading = false;

  // ✅ NEW: Show force login button
  showForceLogin = false;

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private router: Router,
    private authService: AuthService,
    private snackBar: MatSnackBar
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
    });
  }

  showMessage(msg: string) {
    this.snackBar.open(msg, 'Close', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'top'
    });
  }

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

  ngOnInit(): void {

    const token = sessionStorage.getItem('token');

    if (token) {

      const role = this.getRoleFromToken(token);

      if (role === 'admin') {
        this.router.navigate(['/admin-dashboard']);
      }
      else if (role === 'user') {
        this.router.navigate(['/user-dashboard']);
      }
    }
  }

  // ================= NORMAL LOGIN =================
  onLogin() {

    if (this.loginForm.invalid) return;

    this.loading = true;
    this.showForceLogin = false; // reset

    this.http.post<any>(
      'https://localhost:7151/api/auth/login',
      this.loginForm.value
    ).subscribe({

      next: (res) => {

        // Save token
        sessionStorage.setItem('token', res.token);

        const role = this.getRoleFromToken(res.token);

        if (role === 'admin') {
          this.router.navigateByUrl('/admin-dashboard');
        }
        else if (role === 'user') {
          this.router.navigateByUrl('/user-dashboard');
        }

        this.authService.autoRedirect();

        this.loading = false;
      },

      error: (err) => {

        this.loading = false;

        // ✅ Detect active session
        if (err?.error === 'Already logged in' ||
            err?.error === 'User already logged in') {

          this.showMessage(
            'You are already logged in on another tab/device'
          );

          // Show force button
          this.showForceLogin = true;
          return;
        }

        this.showMessage('Login failed');
      }
    });
  }


  // ================= FORCE LOGIN =================
  forceLogin() {

    if (this.loginForm.invalid) return;

    this.loading = true;

    this.http.post<any>(
      'https://localhost:7151/api/auth/login',
      this.loginForm.value
    ).subscribe({

      next: (res) => {

        sessionStorage.setItem('token', res.token);

        const role = this.getRoleFromToken(res.token);

        if (role === 'admin') {
          this.router.navigateByUrl('/admin-dashboard');
        }
        else if (role === 'user') {
          this.router.navigateByUrl('/user-dashboard');
        }

        this.authService.autoRedirect();

        this.showForceLogin = false;
        this.loading = false;
      },

      error: () => {

        this.loading = false;
        this.showForceLogin = false;

        this.showMessage('Force login failed');
      }
    });
  }
}