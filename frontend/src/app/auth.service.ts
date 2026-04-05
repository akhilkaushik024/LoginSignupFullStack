import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private apiUrl = 'https://localhost:7151/api/auth';

  constructor(
    private http: HttpClient,
    private router: Router
  ) {
    this.initDevice();
    this.initTab(); 
  }

  // ================= DEVICE INIT (UNCHANGED) =================
  private initDevice() {

    let device = sessionStorage.getItem('deviceId');

    if (!device) {
      device = crypto.randomUUID();
      sessionStorage.setItem('deviceId', device);
    }
  }

  getDeviceId(): string {
    return sessionStorage.getItem('deviceId')!;
  }

  // ================= TAB INIT (UPDATED) =================
  
  private initTab() {

    if (!window.name) {
      window.name = crypto.randomUUID();
    }
  }

  getTabId(): string {
    return window.name;
  }

  // ================= SIGNUP =================
  signup(payload: any) {
    return this.http.post<{ message: string }>(
      `${this.apiUrl}/signup`,
      payload
    );
  }

  // ================= LOGIN =================
  login(payload: any) {
    return this.http.post<any>(
      `${this.apiUrl}/login`,
      payload,
      { withCredentials: true }
    );
  }

  // ================= REFRESH =================
  async refreshToken(): Promise<string> {

    const res: any = await this.http.post(
      `${this.apiUrl}/refresh`,
      {},
      { withCredentials: true }
    ).toPromise();

    return res.token;
  }

  // ================= LOGOUT =================
  logout() {

    const token = sessionStorage.getItem('token');

    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`
    });

    this.http.post(
      `${this.apiUrl}/logout`,
      {},
      {
        headers,
        withCredentials: true
      }
    ).subscribe({
      next: () => this.clear(),
      error: () => this.clear()
    });
  }

  // ================= FORCE LOGOUT =================
  forceLogout() {
    this.clear();
  }

  // ================= CLEAR SESSION =================
  private clear() {
    sessionStorage.clear();
    window.name = ''; // ✅ Clear tab ID also
    this.router.navigate(['/login']);
  }

  // ================= AUTO REDIRECT =================
  autoRedirect() {

    const token = sessionStorage.getItem('token');

    if (!token) return;

    const payload = JSON.parse(atob(token.split('.')[1]));
    const role = payload.role;

    if (role === 'admin')
      this.router.navigate(['/admin-dashboard']);

    if (role === 'user')
      this.router.navigate(['/user-dashboard']);
  }
}