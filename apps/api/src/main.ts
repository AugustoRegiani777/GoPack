import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { ValidationPipe } from '@nestjs/common'
import type { Request, Response, NextFunction } from 'express'
import { ConfigService } from '@nestjs/config'
import { AppModule } from './app.module'
import { HttpExceptionFilter } from './common/http-exception.filter'
import { ResponseInterceptor } from './common/response.interceptor'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  const config = app.get(ConfigService)
  app.setGlobalPrefix('v1')
  app.useGlobalFilters(new HttpExceptionFilter())
  app.useGlobalInterceptors(new ResponseInterceptor())
  const httpAdapter = app.getHttpAdapter().getInstance()
  if (httpAdapter?.disable) {
    httpAdapter.disable('x-powered-by')
  }
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('X-DNS-Prefetch-Control', 'off')
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-site')
    next()
  })
  const rateWindowMs = Number(config.get<number>('RATE_LIMIT_WINDOW_MS') || 60000)
  const rateMax = Number(config.get<number>('RATE_LIMIT_MAX') || 120)
  const hits = new Map()
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (!rateMax || rateMax <= 0) return next()
    const now = Date.now()
    const forwarded = req.headers['x-forwarded-for']
    const rawIp = Array.isArray(forwarded) ? forwarded[0] : forwarded
    const ip = (rawIp || '').split(',')[0].trim() || req.socket?.remoteAddress || req.ip || 'unknown'
    const entry = hits.get(ip)
    if (!entry || entry.resetAt <= now) {
      hits.set(ip, { count: 1, resetAt: now + rateWindowMs })
    } else {
      entry.count += 1
    }
    const current = hits.get(ip)
    res.setHeader('X-RateLimit-Limit', String(rateMax))
    res.setHeader('X-RateLimit-Remaining', String(Math.max(rateMax - current.count, 0)))
    res.setHeader('X-RateLimit-Reset', String(Math.floor(current.resetAt / 1000)))
    if (current.count > rateMax) {
      return res.status(429).json({ message: 'Rate limit exceeded' })
    }
    return next()
  })
  const rawOrigins = config.get<string>('ALLOWED_ORIGINS') || 'http://localhost:3000,http://127.0.0.1:3000,http://localhost:3002,http://127.0.0.1:3002'
  const allowedOrigins = rawOrigins.split(',').map((o) => o.trim()).filter(Boolean)
  app.enableCors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true)
      if (allowedOrigins.includes(origin)) return callback(null, true)
      return callback(new Error('Not allowed by CORS'))
    },
    methods: ['GET','POST','PATCH','DELETE','OPTIONS'],
  })
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }))
  const port = config.get<number>('PORT') || 3001
  await app.listen(port)
}

bootstrap()
