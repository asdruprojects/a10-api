import config from './config/env.config';
import app from './app';
import { prisma } from './lib/prisma';

async function main() {
  try {
    await prisma.$connect();
    app.listen(config.PORT, () => {
      console.log(`A10 API corriendo en puerto ${config.PORT}`);
    });
  } catch (error) {
    console.error('Error al iniciar el servidor:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

main();
