const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Create test user
  const user = await prisma.usuario.create({
    data: {
      username: 'rosgar',
      password: 'rosgar123', // In production, this should be hashed
      name: 'Test User',
      role: 'USER'
    },
  });
  
  console.log('Created test user:', user);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });