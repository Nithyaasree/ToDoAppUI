import { AfterViewInit, Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TodoService } from '../../services/todo.service';
import { Todo } from '../../models/todo.model';

type SummaryTab = 'overall' | 'priority' | 'today' | 'weekly';
type TaskGroup = 'today' | 'weekly';
type TaskStatus = 'completed' | 'in-progress' | 'yet-to-start';
type TaskPriority = 'high' | 'medium' | 'low';
type TaskViewTab = 'today' | 'weekly' | 'priority';

interface HomeTask {
  id: number;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: Date;
  group: TaskGroup;
}

interface SummaryCard {
  label: string;
  value: number;
  tone: 'overall' | 'priority' | 'today' | 'weekly';
}

@Component({
  selector: 'app-home',
  imports: [CommonModule],
  standalone: true,
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent implements OnInit, AfterViewInit {
  todos: Todo[] = [];
  todayTasks: HomeTask[] = [];
  weeklyTasks: HomeTask[] = [];
  @ViewChild('taskGallery') taskGalleryRef?: ElementRef<HTMLElement>;
  username = '';
  email = '';
  token = '';
  userId = 0;
  successMessage = '';
  showSuccess = false;
  showTaskSliderButtons = false;
  isLoading = false;
  dashboardError = '';
  activeSummaryTab: SummaryTab = 'overall';
  activeTaskTab: TaskViewTab = 'today';
  expandedTaskIds = new Set<number>();

  readonly summaryTabs: Array<{ key: SummaryTab; label: string }> = [
    { key: 'overall', label: 'Overall' },
    { key: 'priority', label: 'Priority Tasks' },
    { key: 'today', label: 'Today' },
    { key: 'weekly', label: 'Weekly' }
  ];

  readonly taskTabs: Array<{ key: TaskViewTab; label: string }> = [
    { key: 'today', label: 'Today Task' },
    { key: 'weekly', label: 'Weekly Task' },
    { key: 'priority', label: 'Priority Task' }
  ];

  constructor(private todoService: TodoService) {}

  ngOnInit() {
    this.username = sessionStorage.getItem('username') || '';
    this.email = sessionStorage.getItem('email') || '';
    this.token = sessionStorage.getItem('authToken') || '';
    this.userId = Number(sessionStorage.getItem('userId')) || 0;
    const message = sessionStorage.getItem('successMessage');

    if (message) {
      this.successMessage = message;
      this.showSuccess = true;
      sessionStorage.removeItem('successMessage');

      setTimeout(() => {
        this.showSuccess = false;
      }, 1000);
    }

    if (!this.userId) {
      this.dashboardError = 'Dashboard information cannot be fetched right now.';
      this.showTaskSliderButtons = false;
      return;
    }

    this.isLoading = true;
    this.dashboardError = '';

    this.todoService.getbytodolistbyuserid(this.userId).subscribe({
      next: (res: Todo[]) => {
        this.todos = Array.isArray(res) ? res : [];
        this.buildTaskSections();
        this.isLoading = false;
      },
      error: () => {
        this.todos = [];
        this.todayTasks = [];
        this.weeklyTasks = [];
        this.isLoading = false;
        this.dashboardError = 'Dashboard information cannot be fetched right now.';
        this.showTaskSliderButtons = false;
      }
    });
  }

  ngAfterViewInit(): void {
    this.queueSliderVisibilityCheck();
  }

  setSummaryTab(tab: SummaryTab): void {
    this.activeSummaryTab = tab;
  }

  setTaskTab(tab: TaskViewTab): void {
    this.activeTaskTab = tab;
    this.queueSliderVisibilityCheck();
  }

  getVisibleTasks(): HomeTask[] {
    if (this.activeTaskTab === 'today') {
      return this.todayTasks;
    }

    if (this.activeTaskTab === 'weekly') {
      return this.weeklyTasks;
    }

    return [...this.todayTasks, ...this.weeklyTasks]
      .filter((task) => task.priority === 'high' || task.priority === 'medium')
      .sort((left, right) => {
        const priorityOrder: Record<TaskPriority, number> = {
          high: 0,
          medium: 1,
          low: 2
        };

        return priorityOrder[left.priority] - priorityOrder[right.priority];
      });
  }

  getSummaryCards(): SummaryCard[] {
    const allTasks = [...this.todayTasks, ...this.weeklyTasks];

    switch (this.activeSummaryTab) {
      case 'today':
        return [
          this.createSummaryCard('Today Completed', this.countByStatus(this.todayTasks, 'completed'), 'today'),
          this.createSummaryCard('Today In Progress', this.countByStatus(this.todayTasks, 'in-progress'), 'today'),
          this.createSummaryCard('Today Yet To Start', this.countByStatus(this.todayTasks, 'yet-to-start'), 'today')
        ];
      case 'weekly':
        return [
          this.createSummaryCard('Weekly Completed', this.countByStatus(this.weeklyTasks, 'completed'), 'weekly'),
          this.createSummaryCard('Weekly In Progress', this.countByStatus(this.weeklyTasks, 'in-progress'), 'weekly'),
          this.createSummaryCard('Weekly Yet To Start', this.countByStatus(this.weeklyTasks, 'yet-to-start'), 'weekly')
        ];
      case 'priority':
        return [
          this.createSummaryCard('High Priority', this.countByPriority(allTasks, 'high'), 'priority'),
          this.createSummaryCard('Medium Priority', this.countByPriority(allTasks, 'medium'), 'priority'),
          this.createSummaryCard('Low Priority', this.countByPriority(allTasks, 'low'), 'priority')
        ];
      default:
        return [
          this.createSummaryCard('Overall Pending', this.countByStatus(allTasks, 'in-progress'), 'overall'),
          this.createSummaryCard('Overall Completed', this.countByStatus(allTasks, 'completed'), 'overall'),
          this.createSummaryCard('Overall Yet To Start', this.countByStatus(allTasks, 'yet-to-start'), 'overall')
        ];
    }
  }

  toggleTask(taskId: number): void {
    if (this.expandedTaskIds.has(taskId)) {
      this.expandedTaskIds.delete(taskId);
      return;
    }

    this.expandedTaskIds.add(taskId);
  }

  isTaskExpanded(taskId: number): boolean {
    return this.expandedTaskIds.has(taskId);
  }

  scrollGallery(gallery: HTMLElement, direction: number): void {
    const firstCard = gallery.querySelector<HTMLElement>('.task-card');
    if (!firstCard) {
      return;
    }

    const galleryStyle = window.getComputedStyle(gallery);
    const gap = parseInt(galleryStyle.columnGap || galleryStyle.gap || '0', 10);
    const scrollAmount = (firstCard.offsetWidth + gap) * 2 * direction;

    gallery.scrollBy({ left: scrollAmount, behavior: 'smooth' });
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    this.queueSliderVisibilityCheck();
  }

  getMetaLabel(task: HomeTask): string {
    return task.group === 'today'
      ? task.dueDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
      : task.dueDate.toLocaleDateString([], { weekday: 'long' });
  }

  getDayBadgeClass(task: HomeTask): string {
    if (task.group !== 'weekly') {
      return '';
    }

    const dayKey = task.dueDate.toLocaleDateString([], { weekday: 'long' }).toLowerCase();
    return `badge-${dayKey}`;
  }

  getToneClass(task: HomeTask): string {
    return task.group === 'today' ? 'task-type-today' : 'task-type-weekly';
  }

  getPriorityBadgeClass(task: HomeTask): string {
    return `priority-${task.priority}`;
  }

  getStatusBadgeClass(task: HomeTask): string {
    return `status-${task.status}`;
  }

  getGroupLabel(task: HomeTask): string {
    return task.group === 'today' ? 'Today' : 'Weekly';
  }

  getTaskSectionTitle(): string {
    if (this.activeTaskTab === 'priority') {
      return 'Priority Task';
    }

    return this.activeTaskTab === 'today' ? 'Today Task' : 'Weekly Task';
  }

  private buildTaskSections(): void {
    const sourceTasks = this.mapTodosToTasks(this.todos);

    this.todayTasks = sourceTasks.filter((task) => task.group === 'today').slice(0, 6);
    this.weeklyTasks = sourceTasks.filter((task) => task.group === 'weekly').slice(0, 7);
    this.queueSliderVisibilityCheck();
  }

  private queueSliderVisibilityCheck(): void {
    setTimeout(() => this.updateSliderVisibility(), 0);
  }

  private updateSliderVisibility(): void {
    const gallery = this.taskGalleryRef?.nativeElement;

    if (!gallery) {
      this.showTaskSliderButtons = false;
      return;
    }

    this.showTaskSliderButtons = gallery.scrollWidth > gallery.clientWidth + 4;
  }

  private mapTodosToTasks(todos: Todo[]): HomeTask[] {
    return todos.map((todo, index) => {
      const dueDate = todo.dueDate ? new Date(todo.dueDate) : this.createRelativeDate(index + 1, 9, 0);
      const group: TaskGroup = this.isSameDay(dueDate, new Date()) ? 'today' : 'weekly';

      return {
        id: todo.toDoItemId,
        title: todo.title,
        description: todo.description || 'No description provided for this task.',
        status: this.normalizeStatus(todo.status),
        priority: this.normalizePriority(todo.priorityStatus),
        dueDate,
        group
      };
    });
  }

  private normalizeStatus(status: string): TaskStatus {
    const value = (status || '').trim().toLowerCase();

    if (value.includes('complete')) {
      return 'completed';
    }

    if (value.includes('progress')) {
      return 'in-progress';
    }

    return 'yet-to-start';
  }

  private normalizePriority(priority: string): TaskPriority {
    const value = (priority || '').trim().toLowerCase();

    if (value.includes('high')) {
      return 'high';
    }

    if (value.includes('medium')) {
      return 'medium';
    }

    return 'low';
  }

  private countByStatus(tasks: HomeTask[], status: TaskStatus): number {
    return tasks.filter((task) => task.status === status).length;
  }

  private countByPriority(tasks: HomeTask[], priority: TaskPriority): number {
    return tasks.filter((task) => task.priority === priority).length;
  }

  private createSummaryCard(label: string, value: number, tone: SummaryCard['tone']): SummaryCard {
    return { label, value, tone };
  }

  private createRelativeDate(offsetDays: number, hours: number, minutes: number): Date {
    const date = new Date();
    date.setDate(date.getDate() + offsetDays);
    date.setHours(hours, minutes, 0, 0);
    return date;
  }

  private isSameDay(left: Date, right: Date): boolean {
    return left.getFullYear() === right.getFullYear()
      && left.getMonth() === right.getMonth()
      && left.getDate() === right.getDate();
  }

}
