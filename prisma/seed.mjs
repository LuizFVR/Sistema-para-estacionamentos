import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const username = (process.env.BOOTSTRAP_ADMIN_USERNAME ?? 'admin').trim().toLowerCase()
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD ?? 'change-me'
  const name = process.env.BOOTSTRAP_ADMIN_NAME ?? 'Administrador'
  const department = process.env.BOOTSTRAP_ADMIN_DEPARTMENT ?? 'Diretoria Geral'

  if (password.length < 8) {
    throw new Error('BOOTSTRAP_ADMIN_PASSWORD must have at least 8 chars.')
  }

  const passwordHash = await bcrypt.hash(password, 10)

  const admin = await prisma.user.upsert({
    where: { username },
    update: {
      name,
      department,
      role: 'coordenador',
      isActive: true,
      passwordHash,
    },
    create: {
      username,
      name,
      department,
      role: 'coordenador',
      isActive: true,
      passwordHash,
    },
  })

  console.log(`Admin user ready: ${admin.username}`)
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
