import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';
import { AuthCustomService } from '../../../core/auth/auth-custom.service';
import { RegisterUserDto } from '../../../core/auth/auth.model';
import { notBlank } from '../../../shared/validators/not-blank.validator';

// A validator on the whole form group, because it needs to compare two controls
function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirm = group.get('confirmPassword')?.value;
  return password === confirm ? null : { passwordsMismatch: true };
}

@Component({
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule, MatFormFieldModule, MatInputModule],
  selector: 'app-register',
  styleUrl: './register.scss',
  templateUrl: './register.html',
})
export class Register {
  private formBuilder = inject(FormBuilder);
  private authService = inject(AuthCustomService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);

  submitting = signal(false);
  registerError = signal<string | null>(null);

  // The same rules as registerZSchema on the API (password 6 to 64 characters)
  registerForm = this.formBuilder.nonNullable.group(
    {
      name: ['', [Validators.required, Validators.maxLength(50), notBlank]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(64)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    const value = this.registerForm.getRawValue();
    // confirmPassword is only for the form, so it is not sent to the API
    const newUser: RegisterUserDto = {
      name: value.name.trim(),
      email: value.email,
      password: value.password,
    };

    this.submitting.set(true);
    this.registerError.set(null);
    this.authService
      .register(newUser)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          this.snackBar.open('Account created, please log in', 'Close', { duration: 5000 });
          this.router.navigate(['/login']);
        },
        error: (err: Error) => this.registerError.set(err.message),
      });
  }
}
