import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

interface SideNavItem {
  label: string;
  route: string;
  icon: string;
  description: string;
}

@Component({
  selector: 'app-sidenav',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './sidenav.component.html',
  styleUrl: './sidenav.component.css'
})
export class SidenavComponent implements OnInit {
  isCollapsed = false;
  username = '';
  email = '';

  readonly navItems: SideNavItem[] = [
    {
      label: 'Dashboard',
      route: '/home',
      icon: 'DB',
      description: 'Overview, metrics, and active priorities'
    },
    {
      label: 'Create Task',
      route: '/createnewlist',
      icon: 'NW',
      description: 'Capture and structure a new task'
    },
    {
      label: 'Todo List',
      route: '/todo',
      icon: 'TL',
      description: 'Review, update, and move work forward'
    }
  ];

  ngOnInit(): void {
    this.username = sessionStorage.getItem('username') || 'Workspace user';
    this.email = sessionStorage.getItem('email') || 'Signed in';
  }

  toggleSidebar(): void {
    this.isCollapsed = !this.isCollapsed;
  }

  getProfileInitials(): string {
    const value = this.username.trim();

    if (!value) {
      return 'U';
    }

    const parts = value.split(' ').filter(Boolean);
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }

    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
}
