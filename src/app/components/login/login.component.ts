import { Component } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { LoginService } from '../../services/login.service';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { User  } from '../../models/user.model';
import { finalize } from 'rxjs/operators';
import { jwtDecode } from 'jwt-decode';

interface JwtClaims {
  UserId?: string;
  userId?: string;
  userid?: string;
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, CommonModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  loginData = { email: '', password: '' };
  loginError = '';
  isSubmitting = false;

  constructor(private loginService: LoginService, private router: Router) {}

  onSubmit(loginForm: NgForm) {
    if (loginForm.invalid) {
      this.loginError = 'Please fill in both email and password.';
      return;
    }

    this.loginError = '';
    this.isSubmitting = true;

    this.loginService.login(this.loginData)
      .pipe(finalize(() => {
        this.isSubmitting = false;
      }))
      .subscribe({
        next: (response: User | any) => {
          const token = response?.token ?? response?.data?.token;
          const email = response?.email ?? response?.emailId ?? response?.data?.emailId ?? this.loginData.email;
          const username = response?.username ?? response?.data?.username;
          const userId = this.getUserIdFromToken(token);

          if (token) {
            sessionStorage.setItem('authToken', token);
            sessionStorage.setItem('email', email);
            if (username) {
              sessionStorage.setItem('username', username);
            }
            if (userId > 0) {
              sessionStorage.setItem('userId', String(userId));
            }
            sessionStorage.setItem('successMessage', 'Login successful!');
            this.router.navigate(['/home']);
          } else {
            this.loginError = 'Login failed. Please try again.';
          }
        },
        error: (error) => {
          this.loginError = error?.error?.message || 'Login failed. Check your credentials and try again.';
        }
      });
  }

  private getUserIdFromToken(token: string): number {
    if (!token) {
      return 0;
    }

    try {
      const payload = jwtDecode<JwtClaims>(token);
      const userId = Number(payload.UserId ?? payload.userId ?? payload.userid);
      return Number.isInteger(userId) && userId > 0 ? userId : 0;
    } catch {
      return 0;
    }
  }
}
