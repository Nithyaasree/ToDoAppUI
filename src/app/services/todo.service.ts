import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Todo } from '../models/todo.model';

@Injectable({
  providedIn: 'root'
})
export class TodoService {
   apiUrl = "https://localhost:7201/api/todo";
  constructor(private http: HttpClient) { }
  getalltodolist(): Observable<any> {
    return this.http.get(`${this.apiUrl}/getalltodolist`);
  }
  createnewtodolist(data:any): Observable<any> {
    return this.http.post(`${this.apiUrl}/createnewtodolist`, data);
  }
  getbytodolistbyid(id:any): Observable<any> {
    return this.http.get(`${this.apiUrl}/${id}/gettodolistbyid`);
  }
  getbytodolistbyuserid(userid:any): Observable<any> {
    return this.http.get(`${this.apiUrl}/${userid}/gettodolistbyuserid`);
  }
 updatetodolist(id:any, data:any): Observable<any> {
   return this.http.post(`${this.apiUrl}/${id}/updatetodolist`, data);
  }
}
