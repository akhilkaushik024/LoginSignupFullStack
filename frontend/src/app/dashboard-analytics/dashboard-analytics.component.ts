import {
  Component,
  AfterViewInit,
  OnDestroy,
  ViewChild,
  ElementRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { AnalyticsService } from '../services/analytics.service';

import { Chart } from 'chart.js/auto';

import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

import * as signalR from '@microsoft/signalr';

@Component({
  selector: 'app-dashboard-analytics',
  standalone: true,
  imports: [CommonModule],
  template: `

    <h3 style="margin-bottom: 12px;">
      📊 Notices Trend
    </h3>

    <!-- CONTROLS -->
    <div style="margin-bottom:15px; display:flex; gap:10px; flex-wrap:wrap">

      <input
        type="text"
        placeholder="Search by date"
        (input)="onSearch($event)"
      />

      <select (change)="onSort($event)">
        <option value="">Sort</option>
        <option value="dateAsc">Date ↑</option>
        <option value="dateDesc">Date ↓</option>
        <option value="countAsc">Count ↑</option>
        <option value="countDesc">Count ↓</option>
      </select>

      <button (click)="exportPDF()">Export PDF</button>
      <button (click)="exportExcel()">Export Excel</button>

    </div>

    <!-- Chart -->
    <canvas #chartCanvas></canvas>

    <!-- Drill Down -->
    <div *ngIf="selectedDetail" style="margin-top:20px;">
      <h4>📌 Drill-down Detail</h4>
      <p><strong>Date:</strong> {{ selectedDetail.date }}</p>
      <p><strong>Notice Count:</strong> {{ selectedDetail.count }}</p>
    </div>

    <!-- TABLE VIEW -->
    <div style="margin-top:25px;">
      <h4>📋 Analytics Table</h4>

      <table border="1" width="100%" cellpadding="8" cellspacing="0">
        <thead style="background:#f2f2f2;">
          <tr>
            <th>S.No</th>
            <th>Date</th>
            <th>Notice Count</th>
          </tr>
        </thead>

        <tbody>
          <tr *ngFor="let row of filteredData; let i = index">
            <td>{{ i + 1 }}</td>
            <td>{{ row.date | date:'mediumDate' }}</td>
            <td>{{ row.count }}</td>
          </tr>

          <tr *ngIf="filteredData.length === 0">
            <td colspan="3" style="text-align:center;">
              No data available
            </td>
          </tr>
        </tbody>
      </table>
    </div>

  `
})
export class DashboardAnalyticsComponent
  implements AfterViewInit, OnDestroy {

  @ViewChild('chartCanvas')
  canvas!: ElementRef<HTMLCanvasElement>;

  private chart?: Chart;
  private hubConnection!: signalR.HubConnection;

  analyticsData: any[] = [];
  filteredData: any[] = [];

  selectedDetail: any = null;

  constructor(
    private analytics: AnalyticsService
  ) {}

  ngAfterViewInit(): void {

  
    this.loadAnalytics();

    
    this.startSignalR();
  }





  loadAnalytics() {

    this.analytics.getNoticesPerDay().subscribe({
      next: (data) => {
        this.analyticsData = data;
        this.filteredData = [...data];
        this.renderChart(this.filteredData);
      },
      error: err => console.error('Analytics error', err)
    });
  }



  

  startSignalR() {

    this.hubConnection = new signalR.HubConnectionBuilder()
      .withUrl('https://localhost:7151/noticehub')
      .withAutomaticReconnect()
      .build();

    this.hubConnection.start()
      .then(() => console.log('Analytics SignalR connected'))
      .catch(err => console.error(err));

    // Refresh analytics when backend notifies
    this.hubConnection.on('AnalyticsUpdated', () => {
      this.loadAnalytics();
    });
  }



  

  renderChart(data: any[]) {

    const labels = data.map(d =>
      new Date(d.date).toLocaleDateString()
    );

    const counts = data.map(d => d.count);

    if (this.chart) {
      this.chart.destroy();
    }

    this.chart = new Chart(
      this.canvas.nativeElement.getContext('2d')!,
      {
        type: 'bar',
        data: {
          labels,
          datasets: [{
            label: 'Notices per day',
            data: counts,
            backgroundColor: '#3f51b5'
          }]
        },
        options: {
          responsive: true,
          onClick: (_, elements) => {
            if (elements.length > 0) {
              const index = elements[0].index;
              const item = data[index];
              this.selectedDetail = {
                date: new Date(item.date).toLocaleDateString(),
                count: item.count
              };
            }
          }
        }
      }
    );
  }





  onSearch(event: any) {

    const value = event.target.value.toLowerCase();

    this.filteredData = this.analyticsData.filter(d =>
      new Date(d.date)
        .toLocaleDateString()
        .toLowerCase()
        .includes(value)
    );

    this.renderChart(this.filteredData);
  }





  onSort(event: any) {

    const value = event.target.value;
    const data = [...this.filteredData];

    switch (value) {

      case 'dateAsc':
        data.sort((a, b) =>
          new Date(a.date).getTime() - new Date(b.date).getTime()
        );
        break;

      case 'dateDesc':
        data.sort((a, b) =>
          new Date(b.date).getTime() - new Date(a.date).getTime()
        );
        break;

      case 'countAsc':
        data.sort((a, b) => a.count - b.count);
        break;

      case 'countDesc':
        data.sort((a, b) => b.count - a.count);
        break;
    }

    this.filteredData = data;
    this.renderChart(this.filteredData);
  }





  exportPDF() {

    if (!this.filteredData.length) return;

    const doc = new jsPDF();
    doc.text('Notices Analytics Report', 20, 20);

    let y = 35;

    this.filteredData.forEach((row, i) => {

      doc.text(
        `${i + 1}. ${new Date(row.date).toLocaleDateString()} - ${row.count}`,
        20,
        y
      );

      y += 8;
    });

    doc.save('notices-report.pdf');
  }



 

  exportExcel() {

    if (!this.filteredData.length) return;

    const excelData = this.filteredData.map((row, i) => ({
      'S.No': i + 1,
      Date: new Date(row.date).toLocaleDateString(),
      Count: row.count
    }));

    const ws = XLSX.utils.json_to_sheet(excelData);
    const wb = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(wb, ws, 'Analytics');

    const buffer = XLSX.write(wb, {
      bookType: 'xlsx',
      type: 'array'
    });

    saveAs(new Blob([buffer]), 'notices-report.xlsx');
  }



 

  ngOnDestroy(): void {

    this.chart?.destroy();
    this.hubConnection?.stop();
  }
}
