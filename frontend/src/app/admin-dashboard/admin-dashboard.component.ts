import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { MatTabChangeEvent } from '@angular/material/tabs';
import { MatSnackBar } from '@angular/material/snack-bar';

import { MaterialModule } from '../material.module';
import { AuthService } from '../auth.service';
import { NoticeBoardComponent } from '../notice-board/notice-board.component';
import { NoticeService } from '../services/notice.service';
import { DashboardAnalyticsComponent } from '../dashboard-analytics/dashboard-analytics.component';
import { SessionService } from '../services/session.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MaterialModule,
    NoticeBoardComponent,
    DashboardAnalyticsComponent
  ],
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.css']
})
export class AdminDashboardComponent implements OnInit, OnDestroy {

  displayedColumns: string[] = [
    'firstName',
    'lastName',
    'email',
    'role',
    'action'
  ];

  pendingUsers: any[] = [];

  constructor(
    private http: HttpClient,
    private noticeService: NoticeService,
    public session: SessionService,
    private authService: AuthService,
    private snackBar: MatSnackBar
  ) {}



  
  showMessage(msg: string) {
    this.snackBar.open(msg, 'Close', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'top'
    });
  }

  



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


  

  private getOrCreateTabId(): string {
    let tabId = this.getCookie('admin_tab_id');

    if (!tabId) {
      tabId = Date.now().toString();
      this.setCookie('admin_tab_id', tabId);
    }

    return tabId;
  }






  ngOnInit() {

    const currentTabId = this.getOrCreateTabId();
    const storedTabId = localStorage.getItem('admin_active_tab');

    if (storedTabId && storedTabId !== currentTabId) {
      this.showMessage('Admin already logged in another tab');
      this.authService.logout();
      return;
    }

    localStorage.setItem('admin_active_tab', currentTabId);

    this.session.startSession(20000);

    this.loadPendingUsers();
    this.noticeService.loadLatest('Admin');
    this.noticeService.startConnection('Admin');
  }





  onTabChange(event: MatTabChangeEvent) {
    const tab = event.tab.textLabel;

    if (tab === 'User Approvals') {
      this.session.startSession(20000);
    } else {
      this.session.clearSession();
    }
  }





  loadPendingUsers() {

    const token = sessionStorage.getItem('token');

    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`
    });

    this.http.get<any[]>(
      'https://localhost:7151/api/admin/pending-users',
      { headers }
    ).subscribe(users => {
      this.pendingUsers = users.map(u => ({
        ...u,
        assignedRole: u.assignedRole || 'user'
      }));
    });
  }





  approveUser(user: any) {

    const token = sessionStorage.getItem('token');

    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`
    });

    this.http.post(
      'https://localhost:7151/api/admin/approve',
      {
        email: user.email,
        role: user.assignedRole || 'user'
      },
      { headers }
    ).subscribe(() => {
      this.showMessage('User approved successfully');
      this.pendingUsers = this.pendingUsers.filter(
        u => u.email !== user.email
      );
    });
  }





  ngOnDestroy() {

    const tabId = this.getCookie('admin_tab_id');
    const stored = localStorage.getItem('admin_active_tab');

    if (tabId && stored === tabId) {
      localStorage.removeItem('admin_active_tab');
    }

    this.deleteCookie('admin_tab_id');

    this.noticeService.stopConnection();
    this.session.clearSession();
  }




  logout() {

    const tabId = this.getCookie('admin_tab_id');
    const stored = localStorage.getItem('admin_active_tab');

    if (tabId && stored === tabId) {
      localStorage.removeItem('admin_active_tab');
    }

    this.deleteCookie('admin_tab_id');

    this.session.clearSession();
    this.authService.logout();
  }
}
