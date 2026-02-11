import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common'
import { Observable } from 'rxjs'
import { map } from 'rxjs/operators'

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<any> {
    if (process.env.RESPONSE_WRAP !== 'true') {
      return next.handle()
    }
    return next.handle().pipe(
      map((data) => ({
        success: true,
        data,
      })),
    )
  }
}
