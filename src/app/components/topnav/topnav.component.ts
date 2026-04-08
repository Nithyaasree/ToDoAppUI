import { Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-topnav',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './topnav.component.html',
  styleUrls: ['./topnav.component.css']
})
export class TopnavComponent implements OnInit{

  username: string = '';
  email: string = '';
  hasSession = false;
  isProfileMenuOpen = false;

  ngOnInit(): void {
    const name = sessionStorage.getItem('username');
    const email = sessionStorage.getItem('email');
    const token = sessionStorage.getItem('authToken');

    if (name) {
      this.username = name;
    }

    if (email) {
      this.email = email;
    }

    this.hasSession = !!token;
  }

  logout() {
    sessionStorage.removeItem('authToken');
    sessionStorage.removeItem('username');
    sessionStorage.removeItem('email');
    sessionStorage.removeItem('userId');
    sessionStorage.removeItem('successMessage');
    window.location.href = '/login';
  }

  toggleProfileMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.isProfileMenuOpen = !this.isProfileMenuOpen;
  }

  closeProfileMenu(): void {
    this.isProfileMenuOpen = false;
  }

  onLogoutOptionClick(event: MouseEvent): void {
    event.stopPropagation();
    this.closeProfileMenu();
    this.logout();
  }

  getProfileInitials(): string {
    const value = (this.username || '').trim();

    if (!value) {
      return 'U';
    }

    const parts = value.split(' ').filter(Boolean);
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }

    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.closeProfileMenu();
  }

}
