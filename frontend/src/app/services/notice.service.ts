import { Injectable } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { BehaviorSubject } from 'rxjs';
import { HttpClient } from '@angular/common/http';

export interface Notice {
  id: number;
  message: string;
  senderRole: string;
  senderName: string;
  targetRole: string;
  createdAt: string;
  isMine?: boolean;
}

@Injectable({ providedIn: 'root' })
export class NoticeService {

  private hub?: signalR.HubConnection;
  private connected = false;

  private noticesSubject = new BehaviorSubject<Notice[]>([]);
  notices$ = this.noticesSubject.asObservable();

  constructor(private http: HttpClient) {}




  loadLatest(userRole: 'Admin' | 'User') {

    this.http.get<Notice[]>('https://localhost:7151/api/notice/latest')
      .subscribe({

        next: data => {

          let filtered: Notice[] = [];

          if (userRole === 'User') {
            filtered = data.filter(n =>
              n.targetRole === 'User' ||
              n.targetRole === 'All'
            );
          }

          if (userRole === 'Admin') {
            filtered = data.filter(n =>
              n.targetRole === 'Admin' ||
              n.targetRole === 'All'
            );
          }

          const enhanced = filtered.map(n => ({
            ...n,

            isMine:
              (userRole === 'Admin' && n.senderRole === 'Admin') ||
              (userRole === 'User' && n.senderRole === 'User')
          }));

          this.noticesSubject.next(enhanced);
        },

        error: err =>
          console.error('❌ Failed to load notices', err)
      });
  }





  startConnection(userRole: 'Admin' | 'User') {

    if (this.connected) {
      return;
    }

    if (this.hub) {
      this.hub.stop();
      this.hub = undefined;
    }

    this.hub = new signalR.HubConnectionBuilder()
      .withUrl('https://localhost:7151/noticehub')
      .withAutomaticReconnect()
      .build();

    this.hub.off('ReceiveNotice');


    this.hub.on('ReceiveNotice', (notice: Notice) => {

      if (userRole === 'User') {
        if (
          notice.targetRole !== 'User' &&
          notice.targetRole !== 'All'
        ) {
          return;
        }
      }

      if (userRole === 'Admin') {
        if (
          notice.targetRole !== 'Admin' &&
          notice.targetRole !== 'All'
        ) {
          return;
        }
      }


      const list = this.noticesSubject.value;

      if (list.some(n => n.id === notice.id)) {
        return;
      }


      const enhanced = {
        ...notice,

        isMine:
          (userRole === 'Admin' && notice.senderRole === 'Admin') ||
          (userRole === 'User' && notice.senderRole === 'User')
      };

      this.noticesSubject.next([
        enhanced,
        ...list
      ]);

    });


    this.connected = true;

    this.hub.start()
      .then(() => {
        console.log('✅ SignalR connected');
      })
      .catch(err => {
        console.error('❌ SignalR error', err);
        this.connected = false;
      });
  }




  stopConnection() {

    if (this.hub) {

      this.hub.off('ReceiveNotice');

      this.hub.stop();

      this.hub = undefined;
    }

    this.connected = false;
  }




  publishNotice(payload: {
    message: string;
    targetRole: string;
  }) {

    return this.http.post(
      'https://localhost:7151/api/notice/publish',
      payload
    ).subscribe();
  }

}
