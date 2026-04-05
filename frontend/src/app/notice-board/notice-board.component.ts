import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MaterialModule } from '../material.module';
import { NoticeService } from '../services/notice.service';
import { Observable, map } from 'rxjs';

@Component({
  selector: 'app-notice-board',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MaterialModule
  ],
  templateUrl: './notice-board.component.html',styleUrls: ['./notice-board.component.css'] 
})
export class NoticeBoardComponent implements OnInit {

  @Input() mode: 'admin' | 'user' = 'user';

  newNotice = '';
  targetRole: 'All' | 'Admin' | 'User' = 'All';

  notices$!: Observable<any[]>;

  private currentRole = '';

  constructor(public noticeService: NoticeService) {}

  ngOnInit(): void {

  
    this.currentRole =
      this.mode === 'admin' ? 'admin' : 'user';

    this.noticeService.loadLatest(
      this.mode === 'admin' ? 'Admin' : 'User'
    );

    this.noticeService.startConnection(
      this.mode === 'admin' ? 'Admin' : 'User'
    );

   
    this.notices$ = this.noticeService.notices$.pipe(
      map(notices =>
        notices.map(n => {

          const sender =
            (n.senderRole || '')
              .toString()
              .toLowerCase();

          const mine =
            sender.includes(this.currentRole);

          return {
            ...n,
            isMine: mine
          };
        })
      )
    );
  }


  publish(): void {

    if (!this.newNotice.trim()) return;

    this.noticeService.publishNotice({
      message: this.newNotice.trim(),
      targetRole: this.targetRole
    });

    this.newNotice = '';
  }
}
