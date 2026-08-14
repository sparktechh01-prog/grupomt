import { PrismaClient } from '../src/generated/prisma/client';
import { hashPassword } from 'better-auth/crypto';

export async function seedAdmin(prisma: PrismaClient): Promise<void> {
  const email = process.env.SEED_SUPER_ADMIN_EMAIL || 'admin@gb.co.mz';
  const password = process.env.SEED_SUPER_ADMIN_PASSWORD || 'ChangeMe123!';
  const name = process.env.SEED_SUPER_ADMIN_NAME || 'Super Admin';

  console.info(
    `[seed-admin] Verificando existência de super admin com email: ${email}`,
  );

  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    console.info(
      `[seed-admin] Utilizador com email ${email} já existe. Ignorando.`,
    );
    return;
  }

  const hashedPassword = await hashPassword(password);

  await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name,
        email,
        emailVerified: true,
        role: 'SUPER_ADMIN',
        status: 'ACTIVE',
        mustChangePassword: false,
      },
    });

    await tx.account.create({
      data: {
        userId: user.id,
        accountId: email,
        providerId: 'credential',
        password: hashedPassword,
      },
    });
  });

  console.info(`[seed-admin] Super admin criado com sucesso.`);
}
export default seedAdmin;
