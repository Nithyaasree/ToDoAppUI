import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { authTokenInterceptor } from './interceptors/auth-token.interceptor';

export const appConfig = {
  providers: [
    provideHttpClient(withInterceptors([authTokenInterceptor]))
  ]
};
