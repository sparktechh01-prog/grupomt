import 'dotenv/config';
import { join } from 'path';
import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { validateEnvOrExit } from './config/validate-env';
import { configureRouting } from './config/configure-routing';

const isProduction = process.env.NODE_ENV === 'production';
// Swagger/OpenAPI schema is never exposed in production, regardless of
// ENABLE_SWAGGER, to avoid leaking route/DTO structure to unauthenticated
// clients. Toggle only applies to non-production environments.
const swaggerEnabled = process.env.ENABLE_SWAGGER === 'true' && !isProduction;

async function bootstrap() {
  validateEnvOrExit(new Logger('Bootstrap'));

  // bodyParser must be disabled so @thallesp/nestjs-better-auth can re-add it
  // with its own configuration (required for Better Auth session handling).
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
  });

  // Produção corre atrás de um reverse proxy que termina o TLS — sem isto o
  // Express vê o pedido como HTTP simples e o cookie de sessão `Secure`
  // (exigido para SameSite=None cross-site, ver auth.config.ts) nunca é
  // aceite/definido correctamente.
  app.set('trust proxy', 1);

  app.use(helmet());

  configureRouting(app);

  // Serves files saved by the local-disk storage fallback (see BlobStorageService)
  // when BLOB_READ_WRITE_TOKEN isn't configured.
  if (!isProduction || process.env.ALLOW_LOCAL_UPLOADS === 'true') {
    app.useStaticAssets(join(process.cwd(), 'uploads'), {
      prefix: '/uploads/',
    });
  }

  // CORS — allow the web frontend to send credentials (session cookies)
  app.enableCors({
    origin: process.env.WEB_ORIGIN?.split(',').map((origin) =>
      origin.trim(),
    ) ?? ['http://localhost:3001'],
    credentials: true,
  });

  // Global exception filter — unified error response shape
  app.useGlobalFilters(new AllExceptionsFilter());

  // Global validation pipe — strip unknown fields, apply DTO decorators
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  if (swaggerEnabled) {
    const config = new DocumentBuilder()
      .setTitle('Grupo M&T API')
      .setDescription('Documentação da API do Grupo M&T')
      .setVersion('1.0')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
        'JWT',
      )
      .build();
    SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));
  }

  await app.listen(process.env.PORT ?? 3000);
  console.log(`Application is running on: ${await app.getUrl()}`);
  if (swaggerEnabled)
    console.log(`Swagger docs available at: ${await app.getUrl()}/docs`);
}

void bootstrap();
