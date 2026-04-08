import { Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CdkDragDrop, DragDropModule, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { jwtDecode } from 'jwt-decode';
import { Todo } from '../../models/todo.model';
import { TodoService } from '../../services/todo.service';

type TodoViewMode = 'card' | 'list';
type TodoFilterKey = 'all' | 'today' | 'weekly' | 'priority';
type CardGroupMode = 'status' | 'priority';

interface BoardColumn {
  key: string;
  label: string;
  todos: Todo[];
}

interface JwtClaims {
  UserId?: string;
  userId?: string;
  userid?: string;
}

@Component({
  selector: 'app-todo',
  standalone: true,
  imports: [CommonModule, FormsModule, DragDropModule],
  templateUrl: './todo.component.html',
  styleUrl: './todo.component.css'
})
export class TodoComponent implements OnInit {
  todos: Todo[] = [];
  boardColumns: BoardColumn[] = [];
  selectedTodo: Todo | null = null;
  editingTodo: Todo | null = null;
  editDescription = '';
  editDueDate = '';
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  showSuccessToast = false;
  currentUserId = 0;
  currentBoardPage = 1;
  currentListPage = 1;
  viewMode: TodoViewMode = 'card';
  isCardModeMenuOpen = false;
  filterKey: TodoFilterKey = 'all';
  cardGroupMode: CardGroupMode = 'status';
  statusFilter = 'all';
  priorityFilter = 'all';
  updatingTodoId: number | null = null;

  readonly filterOptions: Array<{ value: TodoFilterKey; label: string }> = [
    { value: 'all', label: 'Overall' },
    { value: 'priority', label: 'Priority' },
    { value: 'today', label: 'Today' },
    { value: 'weekly', label: 'Weekly' }
  ];

  readonly statusOptions = [
    { value: 'all', label: 'All Status' },
    { value: 'yet-to-start', label: 'Yet To Start' },
    { value: 'in-progress', label: 'In Progress' },
    { value: 'completed', label: 'Completed' }
  ];

  readonly priorityOptions = [
    { value: 'all', label: 'All Priority' },
    { value: 'high', label: 'High' },
    { value: 'medium', label: 'Medium' },
    { value: 'low', label: 'Low' }
  ];

  readonly boardGroupOptions: Array<{ value: CardGroupMode; label: string }> = [
    { value: 'status', label: 'Board By Status' },
    { value: 'priority', label: 'Board By Priority' }
  ];

  readonly editableStatusOptions = this.statusOptions.filter((option) => option.value !== 'all');
  readonly editablePriorityOptions = this.priorityOptions.filter((option) => option.value !== 'all');
  readonly boardPageSizeOptions = [5, 10, 15, 25, 50];
  boardPageSize = 10;
  readonly listPageSize = 5;

  constructor(private readonly todoService: TodoService) {}

  ngOnInit(): void {
    this.currentUserId = this.resolveUserId();

    if (!this.currentUserId) {
      this.errorMessage = 'User session is missing a valid user id. Please sign in again.';
      return;
    }

    this.loadTodos();
  }

  loadTodos(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.todoService.getbytodolistbyuserid(this.currentUserId).subscribe({
      next: (response: Todo[]) => {
        this.todos = Array.isArray(response) ? response : [];
        this.ensureValidBoardPage();
        this.refreshBoardColumns();
        this.ensureValidListPage();
        this.isLoading = false;
      },
      error: (error) => {
        this.isLoading = false;
        this.errorMessage = error?.error?.message || 'Unable to load the todo list right now.';
      }
    });
  }

  setViewMode(mode: TodoViewMode): void {
    this.viewMode = mode;

    if (mode !== 'card') {
      this.isCardModeMenuOpen = false;
    }

    this.ensureValidListPage();
  }

  toggleCardModeMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.viewMode = 'card';
    this.isCardModeMenuOpen = !this.isCardModeMenuOpen;
  }

  setCardGroupMode(mode: CardGroupMode): void {
    this.cardGroupMode = mode;
    this.viewMode = 'card';
    this.isCardModeMenuOpen = false;
    this.currentBoardPage = 1;
    this.refreshBoardColumns();
  }

  getBoardColumns(): BoardColumn[] {
    return this.boardColumns;
  }

  getPaginatedBoardTodos(): Todo[] {
    const filteredTodos = this.getFilteredTodos();
    const startIndex = (this.currentBoardPage - 1) * this.boardPageSize;
    return filteredTodos.slice(startIndex, startIndex + this.boardPageSize);
  }

  getTotalBoardPages(): number {
    return Math.max(1, Math.ceil(this.getFilteredTodos().length / this.boardPageSize));
  }

  getVisibleBoardPages(): number[] {
    const totalPages = this.getTotalBoardPages();
    const startPage = Math.max(1, this.currentBoardPage - 1);
    const endPage = Math.min(totalPages, startPage + 2);
    const pages: number[] = [];

    for (let page = Math.max(1, endPage - 2); page <= endPage; page += 1) {
      pages.push(page);
    }

    return pages;
  }

  getPaginatedTodos(): Todo[] {
    const filteredTodos = this.getFilteredTodos();
    const startIndex = (this.currentListPage - 1) * this.listPageSize;
    return filteredTodos.slice(startIndex, startIndex + this.listPageSize);
  }

  getTotalListPages(): number {
    return Math.max(1, Math.ceil(this.getFilteredTodos().length / this.listPageSize));
  }

  getVisibleListPages(): number[] {
    const totalPages = this.getTotalListPages();
    const startPage = Math.max(1, this.currentListPage - 1);
    const endPage = Math.min(totalPages, startPage + 2);
    const pages: number[] = [];

    for (let page = Math.max(1, endPage - 2); page <= endPage; page += 1) {
      pages.push(page);
    }

    return pages;
  }

  getFilteredTodos(): Todo[] {
    return this.todos.filter((todo) => {
      const dueDate = this.parseDueDate(todo.dueDate);
      const matchesFilterKey = this.matchesFilterKey(todo, dueDate);
      const matchesStatus = this.statusFilter === 'all' || this.normalizeValue(todo.status) === this.statusFilter;
      const matchesPriority = this.priorityFilter === 'all' || this.normalizeValue(todo.priorityStatus) === this.priorityFilter;

      return matchesFilterKey && matchesStatus && matchesPriority;
    });
  }

  getStatusClass(status: string): string {
    return `status-${this.normalizeValue(status)}`;
  }

  getPriorityClass(priority: string): string {
    return `priority-${this.normalizeValue(priority)}`;
  }

  getDueLabel(todo: Todo): string {
    const dueDate = this.parseDueDate(todo.dueDate);

    if (!dueDate) {
      return 'No due date';
    }

    if (this.isSameDay(dueDate, new Date())) {
      return `Today, ${dueDate.toLocaleDateString()}`;
    }

    return dueDate.toLocaleDateString([], {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  getCreatedAtLabel(todo: Todo): string {
    return this.getFullDateLabel(todo.createdAt);
  }

  getTaskDescription(todo: Todo): string {
    return todo.description?.trim() || 'No description available.';
  }

  getFullDateLabel(value: string): string {
    const parsedDate = this.parseDueDate(value);

    if (!parsedDate) {
      return 'Not available';
    }

    return parsedDate.toLocaleString([], {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  }

  isCompactColumn(column: BoardColumn): boolean {
    return column.todos.length >= 5;
  }

  openTaskDetails(todo: Todo, event?: Event): void {
    event?.stopPropagation();
    event?.preventDefault();
    this.selectedTodo = todo;
  }

  openTaskEditor(todo: Todo, event?: Event): void {
    event?.stopPropagation();
    event?.preventDefault();
    this.selectedTodo = null;
    this.editingTodo = todo;
    this.editDescription = todo.description || '';
    this.editDueDate = this.toDateInputValue(todo.dueDate);
  }

  closeTaskDetails(): void {
    this.selectedTodo = null;
  }

  closeTaskEditor(): void {
    this.editingTodo = null;
    this.editDescription = '';
    this.editDueDate = '';
  }

  saveTaskEdits(): void {
    if (!this.editingTodo) {
      return;
    }

    const description = this.editDescription.trim();
    const dueDate = this.editDueDate || this.toDateInputValue(this.editingTodo.dueDate);

    this.updateTodo(
      this.editingTodo,
      {
        description,
        dueDate
      },
      'Task updated successfully.',
      () => this.closeTaskEditor()
    );
  }

  trackByTodoId(_index: number, todo: Todo): number {
    return todo.toDoItemId;
  }

  onBoardDrop(event: CdkDragDrop<Todo[]>, columnKey: string): void {
    const draggedTodo = event.item.data as Todo | undefined;

    if (!draggedTodo) {
      return;
    }

    if (event.previousContainer === event.container) {
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
      return;
    }

    transferArrayItem(
      event.previousContainer.data,
      event.container.data,
      event.previousIndex,
      event.currentIndex
    );

    if (this.cardGroupMode === 'priority') {
      if (this.normalizeValue(draggedTodo.priorityStatus) === columnKey) {
        return;
      }

      this.updateTodo(draggedTodo, { priorityStatus: columnKey }, 'Priority updated successfully.');
      return;
    }

    if (this.normalizeValue(draggedTodo.status) === columnKey) {
      return;
    }

    this.updateTodo(draggedTodo, { status: columnKey }, 'Status updated successfully.');
  }

  onStatusChange(todo: Todo, status: string): void {
    if (this.normalizeValue(todo.status) === status) {
      return;
    }

    this.updateTodo(todo, { status }, 'Status updated successfully.');
  }

  onPriorityChange(todo: Todo, priorityStatus: string): void {
    if (this.normalizeValue(todo.priorityStatus) === priorityStatus) {
      return;
    }

    this.updateTodo(todo, { priorityStatus }, 'Priority updated successfully.');
  }

  goToListPage(page: number): void {
    if (page < 1 || page > this.getTotalListPages() || page === this.currentListPage) {
      return;
    }

    this.currentListPage = page;
  }

  goToPreviousListPage(): void {
    this.goToListPage(this.currentListPage - 1);
  }

  goToNextListPage(): void {
    this.goToListPage(this.currentListPage + 1);
  }

  onBoardPageSizeChange(value: number | string): void {
    this.boardPageSize = Number(value) || 10;
    this.currentBoardPage = 1;
    this.refreshBoardColumns();
  }

  goToBoardPage(page: number): void {
    if (page < 1 || page > this.getTotalBoardPages() || page === this.currentBoardPage) {
      return;
    }

    this.currentBoardPage = page;
    this.refreshBoardColumns();
  }

  goToPreviousBoardPage(): void {
    this.goToBoardPage(this.currentBoardPage - 1);
  }

  goToNextBoardPage(): void {
    this.goToBoardPage(this.currentBoardPage + 1);
  }

  isUpdating(todoId: number): boolean {
    return this.updatingTodoId === todoId;
  }

  onFilterKeyChange(value: TodoFilterKey): void {
    this.filterKey = value;
    this.currentBoardPage = 1;
    this.refreshBoardColumns();
    this.currentListPage = 1;
  }

  onStatusFilterChange(value: string): void {
    this.statusFilter = value;
    this.currentBoardPage = 1;
    this.refreshBoardColumns();
    this.currentListPage = 1;
  }

  onPriorityFilterChange(value: string): void {
    this.priorityFilter = value;
    this.currentBoardPage = 1;
    this.refreshBoardColumns();
    this.currentListPage = 1;
  }

  getConnectedDropLists(): string[] {
    return this.boardColumns.map((column) => this.getDropListId(column.key));
  }

  getDropListId(columnKey: string): string {
    return `todo-drop-list-${this.cardGroupMode}-${columnKey}`;
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.isCardModeMenuOpen = false;
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.editingTodo) {
      this.closeTaskEditor();
      return;
    }

    this.closeTaskDetails();
  }

  private matchesFilterKey(todo: Todo, dueDate: Date | null): boolean {
    switch (this.filterKey) {
      case 'today':
        return !!dueDate && this.isSameDay(dueDate, new Date());
      case 'weekly':
        return !!dueDate && !this.isSameDay(dueDate, new Date()) && this.isWithinNextWeek(dueDate);
      case 'priority':
        return ['high', 'medium'].includes(this.normalizeValue(todo.priorityStatus));
      default:
        return true;
    }
  }

  private normalizeValue(value: string): string {
    return (value || '').trim().toLowerCase();
  }

  private parseDueDate(value: string): Date | null {
    if (!value) {
      return null;
    }

    const parsedDate = new Date(value);
    return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
  }

  private toDateInputValue(value: string): string {
    const parsedDate = this.parseDueDate(value);

    if (!parsedDate) {
      return '';
    }

    const year = parsedDate.getFullYear();
    const month = String(parsedDate.getMonth() + 1).padStart(2, '0');
    const day = String(parsedDate.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private isSameDay(left: Date, right: Date): boolean {
    return left.getFullYear() === right.getFullYear()
      && left.getMonth() === right.getMonth()
      && left.getDate() === right.getDate();
  }

  private isWithinNextWeek(date: Date): boolean {
    const today = new Date();
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const end = new Date(start);
    end.setDate(end.getDate() + 7);

    return date >= start && date <= end;
  }

  private resolveUserId(): number {
    const storedUserId = Number(sessionStorage.getItem('userId'));
    if (Number.isInteger(storedUserId) && storedUserId > 0) {
      return storedUserId;
    }

    const token = sessionStorage.getItem('authToken') || '';
    if (!token) {
      return 0;
    }

    try {
      const payload = jwtDecode<JwtClaims>(token);
      const userId = Number(payload.UserId ?? payload.userId ?? payload.userid);

      if (Number.isInteger(userId) && userId > 0) {
        sessionStorage.setItem('userId', String(userId));
        return userId;
      }

      return 0;
    } catch {
      return 0;
    }
  }

  private updateTodo(todo: Todo, changes: Partial<Todo>, successMessage: string, onSuccess?: () => void): void {
    const previousTodo: Todo = { ...todo };
    const updatedTodo: Todo = { ...todo, ...changes };

    Object.assign(todo, changes);
    this.refreshBoardColumns();
    this.updatingTodoId = todo.toDoItemId;
    this.errorMessage = '';

    this.todoService.updatetodolist(todo.toDoItemId, updatedTodo).subscribe({
      next: (response) => {
        const responseTodo = response?.data as Todo | undefined;
        if (responseTodo) {
          const index = this.todos.findIndex((item) => item.toDoItemId === responseTodo.toDoItemId);
          if (index !== -1) {
            this.todos[index] = responseTodo;
          }
        }

        this.updatingTodoId = null;
        if (this.editingTodo?.toDoItemId === todo.toDoItemId) {
          this.closeTaskEditor();
        }
        this.ensureValidBoardPage();
        this.refreshBoardColumns();
        this.ensureValidListPage();
        onSuccess?.();
        this.showToast(successMessage);
      },
      error: (error) => {
        Object.assign(todo, previousTodo);
        this.updatingTodoId = null;
        this.refreshBoardColumns();
        this.errorMessage = error?.error?.message || 'Unable to update the todo item right now.';
      }
    });
  }

  private refreshBoardColumns(): void {
    const items = this.getPaginatedBoardTodos();

    if (this.cardGroupMode === 'priority') {
      this.boardColumns = this.editablePriorityOptions.map((option) => ({
        key: option.value,
        label: option.label,
        todos: items.filter((todo) => this.normalizeValue(todo.priorityStatus) === option.value)
      }));
      return;
    }

    this.boardColumns = this.editableStatusOptions.map((option) => ({
      key: option.value,
      label: option.label,
      todos: items.filter((todo) => this.normalizeValue(todo.status) === option.value)
    }));
  }

  private ensureValidBoardPage(): void {
    const totalPages = this.getTotalBoardPages();

    if (this.currentBoardPage > totalPages) {
      this.currentBoardPage = totalPages;
    }

    if (this.currentBoardPage < 1) {
      this.currentBoardPage = 1;
    }
  }

  private ensureValidListPage(): void {
    const totalPages = this.getTotalListPages();

    if (this.currentListPage > totalPages) {
      this.currentListPage = totalPages;
    }

    if (this.currentListPage < 1) {
      this.currentListPage = 1;
    }
  }

  private showToast(message: string): void {
    this.successMessage = message;
    this.showSuccessToast = true;

    setTimeout(() => {
      this.showSuccessToast = false;
      this.successMessage = '';
    }, 2500);
  }

}
