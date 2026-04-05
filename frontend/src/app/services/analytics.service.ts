import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface NoticeAnalytics {
  date: string;
  count: number;
}

@Injectable({ providedIn: 'root' })
export class AnalyticsService {

  constructor(private http: HttpClient) {}

  getNoticesPerDay(): Observable<NoticeAnalytics[]> {
    return this.http.get<NoticeAnalytics[]>(
      'https://localhost:7151/api/analytics/notices-per-day'
    );
  }
}
