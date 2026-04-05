import { NgModule } from '@angular/core';

import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTableModule } from '@angular/material/table';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';


import { MatDividerModule } from '@angular/material/divider';
import { MatProgressBarModule } from '@angular/material/progress-bar';


@NgModule({
  exports: [

  
    MatInputModule,
    MatSelectModule,

   
    MatButtonModule,
    MatIconModule,

 
    MatCardModule,
    MatToolbarModule,
    MatTabsModule,
    MatDividerModule,        

    
    MatTableModule,
    MatChipsModule,

    
    MatSnackBarModule,
    MatProgressSpinnerModule,
    MatProgressBarModule    
  ]
})
export class MaterialModule {}











