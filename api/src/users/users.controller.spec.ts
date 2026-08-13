// Mock ESM-only packages so Jest CJS runner can process them.
jest.mock('@thallesp/nestjs-better-auth', () => ({
  AllowAnonymous: () => () => {},
  Public: () => () => {},
  Roles: () => () => {},
  Session: () => () => {},
}));
jest.mock('../auth/auth.config', () => ({
  auth: { api: { createUser: jest.fn() } },
}));
// Keep the real enums (PermissionSection/PermissionLevel, used by class-validator
// decorators in ./dto/set-permissions.dto.ts) but stub the heavy PrismaClient class.
jest.mock('../generated/prisma/client', () => ({
  ...jest.requireActual('../generated/prisma/client'),
  PrismaClient: jest.fn(),
}));
jest.mock('better-auth/crypto', () => ({
  generateRandomString: jest.fn(() => 'aaaaaaaaaaaa'),
  hashPassword: jest.fn((password: string) =>
    Promise.resolve(`hashed:${password}`),
  ),
  verifyPassword: jest.fn(
    ({ hash, password }: { hash: string; password: string }) =>
      Promise.resolve(hash === `hashed:${password}`),
  ),
}));

import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

const mockUsersService = {
  create: jest.fn(),
  findAll: jest.fn(),
  findOne: jest.fn(),
  findMe: jest.fn(),
  update: jest.fn(),
  updateProfile: jest.fn(),
  remove: jest.fn(),
};

describe('UsersController', () => {
  let controller: UsersController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: mockUsersService }],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
