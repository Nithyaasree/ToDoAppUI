import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';   
import { SidenavComponent } from './components/sidenav/sidenav.component';
import { TopnavComponent } from './components/topnav/topnav.component';
import { Router } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CommonModule, SidenavComponent, TopnavComponent],
  template: `
    <ng-container *ngIf="showShell(); else plainRoute">
      <div class="app-shell">
        <app-topnav></app-topnav>
        <div class="app-body">
          <app-sidenav></app-sidenav>
          <main class="app-page">
            <router-outlet></router-outlet>
          </main>
        </div>
      </div>
    </ng-container>

    <ng-template #plainRoute>
      <router-outlet></router-outlet>
    </ng-template>
  `,
  styleUrls: ['./app.component.css']            
})
export class AppComponent {
  title = 'TodoAppUi';

  constructor(private router: Router) {}

  showShell(): boolean {
    return !['/login', '/register'].some((path) => this.router.url.startsWith(path));
  }
}