import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { Request, Response, NextFunction } from 'express'

@Injectable()
export class AuthMiddleware implements NestMiddleware {
  constructor(private readonly config: ConfigService) {}

  use(req: Request, _res: Response, next: NextFunction) {
    if (this.config.get<string>('AUTH_ENABLED') !== 'true') {
      return next()
    }
    const auth = req.headers.authorization || ''
    const headerToken = auth.startsWith('Bearer ') ? auth.slice(7) : ''
    const queryToken = typeof req.query?.token === 'string' ? req.query.token : ''
    const token = headerToken || queryToken
    const expected = this.config.get<string>('AUTH_TOKEN') || ''
    if (!expected || token !== expected) {
      throw new UnauthorizedException('Unauthorized')
    }
    return next()
  }
}
