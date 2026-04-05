import {
  Component,
  OnInit,
  OnDestroy,
  HostListener
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { MatTabChangeEvent } from '@angular/material/tabs';
import { MatSnackBar } from '@angular/material/snack-bar';

import { MaterialModule } from '../material.module';
import { NoticeBoardComponent } from '../notice-board/notice-board.component';
import { SessionService } from '../services/session.service';
import { NoticeService } from '../services/notice.service';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-user-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MaterialModule,
    NoticeBoardComponent
  ],
  templateUrl: './user-dashboard.component.html',
  styleUrl: './user-dashboard.component.css'
})
export class UserDashboardComponent implements OnInit, OnDestroy {

  adminMessage = '';
  private inSecureArea = false;

  constructor(
    private http: HttpClient,
    public session: SessionService,
    private noticeService: NoticeService,
    private snackBar: MatSnackBar,
    private authService: AuthService
  ) {}

  /* ===============================
     COOKIE HELPERS
  =============================== */

  private getCookie(name: string): string | null {
    const match = document.cookie.match(
      new RegExp('(^| )' + name + '=([^;]+)')
    );
    return match ? match[2] : null;
  }

  private setCookie(name: string, value: string) {
    document.cookie = `${name}=${value}; path=/`;
  }

  private deleteCookie(name: string) {
    document.cookie = `${name}=; Max-Age=0; path=/`;
  }

  /* ===============================
     TAB ID (COOKIE)
  =============================== */

  private getOrCreateTabId(): string {

    let tabId = this.getCookie('user_tab_id');

    if (!tabId) {
      tabId = Date.now().toString();
      this.setCookie('user_tab_id', tabId);
    }

    return tabId;
  }

  showMessage(msg: string) {
    this.snackBar.open(msg, 'Close', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'top'
    });
  }

  ngOnInit() {

    const currentTabId = this.getOrCreateTabId();

    const storedTabId = localStorage.getItem('user_active_tab');

    if (storedTabId && storedTabId !== currentTabId) {
      this.showMessage('User already logged in another tab');
      this.authService.logout();
      return;
    }

    localStorage.setItem('user_active_tab', currentTabId);

    this.session.clearSession();

    this.noticeService.loadLatest('User');
    this.noticeService.startConnection('User');
  }

  onTabChange(event: MatTabChangeEvent) {

    if (event.index === 2) {

      this.inSecureArea = true;
      this.session.startSession(20000);
      return;
    }

    this.inSecureArea = false;
    this.session.clearSession();
  }

  @HostListener('window:mousemove')
  @HostListener('window:click')
  @HostListener('window:keydown')
  @HostListener('window:scroll')
  handleUserActivity() {

    if (this.inSecureArea) {
      this.session.resetSession();
    }
  }

  sendToAdmin() {

    const token = sessionStorage.getItem('token');

    if (!token) {
      this.showMessage('Not authenticated');
      return;
    }

    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`
    });

    this.http.post(
      'https://localhost:7151/api/notice/send-to-admin',
      { message: this.adminMessage },
      { headers }
    ).subscribe({
      next: () => {
        this.showMessage('Message sent to admin');
        this.adminMessage = '';
      },
      error: () => {
        this.showMessage('Failed to send message');
      }
    });
  }

  ngOnDestroy() {

    const tabId = this.getCookie('user_tab_id');
    const stored = localStorage.getItem('user_active_tab');

    if (tabId && stored === tabId) {
      localStorage.removeItem('user_active_tab');
    }

    this.deleteCookie('user_tab_id');

    this.noticeService.stopConnection();
    this.session.clearSession();
  }

  logout() {

    const tabId = this.getCookie('user_tab_id');
    const stored = localStorage.getItem('user_active_tab');

    if (tabId && stored === tabId) {
      localStorage.removeItem('user_active_tab');
    }

    this.deleteCookie('user_tab_id');

    this.session.clearSession();
    this.authService.logout();
  }
}
