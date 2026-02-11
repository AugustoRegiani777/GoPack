import Joi from 'joi'

export const envSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  PORT: Joi.number().default(3001),
  DATABASE_URL: Joi.string().required(),
  ALLOWED_ORIGINS: Joi.string().default('http://localhost:3000,http://localhost:3002'),
  AUTH_ENABLED: Joi.string().valid('true', 'false').default('false'),
  AUTH_TOKEN: Joi.string().allow('').default(''),
  RESPONSE_WRAP: Joi.string().valid('true', 'false').default('false'),
  RATE_LIMIT_WINDOW_MS: Joi.number().default(60000),
  RATE_LIMIT_MAX: Joi.number().default(120),
})
