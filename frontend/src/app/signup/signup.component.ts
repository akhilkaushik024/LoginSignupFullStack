import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
  AbstractControl,
  ValidationErrors,
  FormGroup
} from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

import { MaterialModule } from '../material.module';
import { AuthService } from '../auth.service';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, MaterialModule],
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.css']
})
export class SignupComponent implements OnInit {

  signupForm!: FormGroup;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  showMessage(msg: string) {
    this.snackBar.open(msg, 'Close', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'top'
    });
  }

  ngOnInit(): void {

    this.signupForm = this.fb.group(
      {
        firstName: ['', Validators.required],
        lastName: ['', Validators.required],
        email: ['', [Validators.required, Validators.email]],
        password: ['', [Validators.required, Validators.minLength(6)]],
        confirmPassword: ['', Validators.required],
        role: ['user', Validators.required]
      },
      {
        validators: this.passwordMatchValidator
      }
    );
  }

  passwordMatchValidator(
    control: AbstractControl
  ): ValidationErrors | null {

    const password = control.get('password')?.value;
    const confirmPassword =
      control.get('confirmPassword')?.value;

    if (!password || !confirmPassword) {
      return null;
    }

    return password === confirmPassword
      ? null
      : { passwordMismatch: true };
  }

  onSignup() {

    if (this.signupForm.invalid) return;

    const { confirmPassword, ...form } =
      this.signupForm.value;

    const payload = {
      FirstName: form.firstName,
      LastName: form.lastName,
      Email: form.email,
      Password: form.password,
      Role: form.role
    };

    this.authService.signup(payload).subscribe({

      // ✅ SUCCESS
      next: (res: any) => {

        const msg =
          res?.message ||
          'Signup successful. Wait for admin approval.';

        this.showMessage(msg);

        this.router.navigate(['/login']);
      },

      // ✅ ERROR (FIXED - NO CRASH)
      error: (err) => {

        let msg = 'Signup failed';

        // If backend sends plain text
        if (typeof err.error === 'string') {
          msg = err.error;
        }

        // If backend sends JSON
        else if (err.error?.message) {
          msg = err.error.message;
        }

        this.showMessage(msg);
      }

    });
  }
}