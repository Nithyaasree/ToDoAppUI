import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class LoginService {
    apiUrl = "https://localhost:7201/api/Auth";

  constructor(private http: HttpClient) { }

    login(data:any): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, data);
  }

}
