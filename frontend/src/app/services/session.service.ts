import { Injectable } from '@angular/core';
import { AuthService } from '../auth.service';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({ providedIn: 'root' })
export class SessionService {

  private timer: any = null;
  private timeoutMs = 20000;
  private isRunning = false; 

  constructor(
    private auth: AuthService,
    private snackBar: MatSnackBar
  ) {}



 

  startSession(timeoutMs?: number) {

    if (timeoutMs) {
      this.timeoutMs = timeoutMs;
    }

    this.clearSession();

    this.isRunning = true; 

    this.timer = setTimeout(() => {

      this.isRunning = false;

      this.snackBar.open(
        'Session expired. Logging out...',
        'Close',
        {
          duration: 3000,
          horizontalPosition: 'center',
          verticalPosition: 'top'
        }
      );

      setTimeout(() => {
        this.auth.logout();
      }, 1000);

    }, this.timeoutMs);
  }





  resetSession() {

    
    if (!this.isRunning) return;

    this.startSession(this.timeoutMs);
  }





  clearSession() {

    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    this.isRunning = false; 
  }
}
