import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { jwtDecode } from 'jwt-decode';
import { Todo } from '../../models/todo.model';
import { TodoService } from '../../services/todo.service';

interface JwtClaims {
  UserId?: string;
  userId?: string;
  userid?: string;
}

@Component({
  selector: 'app-createnewtodolist',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './createnewtodolist.component.html',
  styleUrl: './createnewtodolist.component.css'
})
export class CreatenewtodolistComponent implements OnInit {
  isSubmitting = false;
  submitError = '';
  submitSuccess = '';
  showSuccessToast = false;
  currentUserId = 0;
  readonly todoForm;

  readonly statusOptions = [
    { label: 'Yet To Start', value: 'yet-to-start' },
    { label: 'In Progress', value: 'in-progress' },
    { label: 'Completed', value: 'completed' }
  ];

  readonly priorityOptions = [
    { label: 'High', value: 'high' },
    { label: 'Medium', value: 'medium' },
    { label: 'Low', value: 'low' }
  ];

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly todoService: TodoService
  ) {
    this.todoForm = this.formBuilder.nonNullable.group({
      title: ['', [Validators.required, Validators.maxLength(120)]],
      description: ['', [Validators.required, Validators.maxLength(600)]],
      status: ['yet-to-start', Validators.required],
      priorityStatus: ['medium', Validators.required],
      dueDate: [this.getTodayDateValue(), Validators.required]
    });
  }

  ngOnInit(): void {
    this.currentUserId = this.resolveUserId();

    if (!this.currentUserId) {
      this.submitError = 'User session is missing a valid user id. Please sign in again.';
    }
  }

  onSubmit(): void {
    if (this.todoForm.invalid) {
      this.todoForm.markAllAsTouched();
      this.submitError = 'Please complete all required fields before creating the task.';
      this.submitSuccess = '';
      return;
    }

    if (!this.currentUserId) {
      this.submitError = 'Unable to create the task because the current user id is unavailable.';
      this.submitSuccess = '';
      return;
    }

    const formValue = this.todoForm.getRawValue();
    const payload: Todo = {
      toDoItemId: 0,
      title: formValue.title.trim(),
      description: formValue.description.trim(),
      status: formValue.status,
      priorityStatus: formValue.priorityStatus,
      dueDate: formValue.dueDate,
      userId: this.currentUserId,
      createdAt: new Date().toISOString()
    };

    this.isSubmitting = true;
    this.submitError = '';
    this.submitSuccess = '';

    this.todoService.createnewtodolist(payload)
      .pipe(finalize(() => {
        this.isSubmitting = false;
      }))
      .subscribe({
        next: () => {
          this.submitSuccess = 'Todo list created successfully.';
          this.showSuccessToast = true;
          this.todoForm.reset({
            title: '',
            description: '',
            status: 'yet-to-start',
            priorityStatus: 'medium',
            dueDate: this.getTodayDateValue()
          });

          setTimeout(() => {
            this.showSuccessToast = false;
            this.submitSuccess = '';
          }, 2500);
        },
        error: (error) => {
          this.showSuccessToast = false;
          this.submitError = error?.error?.message || 'Unable to create the todo item right now.';
        }
      });
  }

  hasError(controlName: 'title' | 'description' | 'status' | 'priorityStatus' | 'dueDate'): boolean {
    const control = this.todoForm.get(controlName);
    return !!control && control.invalid && (control.dirty || control.touched);
  }

  private getTodayDateValue(): string {
    return new Date().toISOString().split('T')[0];
  }

  private resolveUserId(): number {
    const storedUserId = Number(sessionStorage.getItem('userId'));
    if (Number.isInteger(storedUserId) && storedUserId > 0) {
      return storedUserId;
    }

    const token = sessionStorage.getItem('authToken') || '';
    const tokenUserId = this.getUserIdFromJwt(token);

    if (Number.isInteger(tokenUserId) && tokenUserId > 0) {
      sessionStorage.setItem('userId', String(tokenUserId));
      return tokenUserId;
    }

    return 0;
  }

  private getUserIdFromJwt(token: string): number {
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
