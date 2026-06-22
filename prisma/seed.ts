import 'dotenv/config';
import {
  IssuePriority,
  IssueStatus,
  PrismaClient,
} from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

/** IDs fijos para probar filtros en Postman/Thunder */
const USERS = {
  maria: 'a1000001-0000-4000-8000-000000000001',
  carlos: 'a1000001-0000-4000-8000-000000000002',
  ana: 'a1000001-0000-4000-8000-000000000003',
} as const;

const MEETINGS = {
  week22: 'b2000001-0000-4000-8000-000000000001',
  week25: 'b2000001-0000-4000-8000-000000000002',
} as const;

const ISSUES = {
  overdueReport: 'c3000001-0000-4000-8000-000000000001',
  okrsUpdate: 'c3000001-0000-4000-8000-000000000002',
  agendaNoTodos: 'c3000001-0000-4000-8000-000000000003',
  resolved: 'c3000001-0000-4000-8000-000000000004',
  hiring: 'c3000001-0000-4000-8000-000000000005',
} as const;

async function main() {
  await prisma.todo.deleteMany();
  await prisma.issue.deleteMany();
  await prisma.meeting.deleteMany();
  await prisma.user.deleteMany();

  await prisma.user.createMany({
    data: [
      { id: USERS.maria, name: 'María García', email: 'maria@anagram.com', role: 'leader' },
      { id: USERS.carlos, name: 'Carlos Ruiz', email: 'carlos@anagram.com', role: 'manager' },
      { id: USERS.ana, name: 'Ana López', email: 'ana@anagram.com', role: 'member' },
    ],
  });

  await prisma.meeting.createMany({
    data: [
      { id: MEETINGS.week22, week_number: 22 },
      { id: MEETINGS.week25, week_number: 25 },
    ],
  });

  // Issues pensados para cubrir orden, days_delayed, filtros y conteos de to-do's
  await prisma.issue.createMany({
    data: [
      {
        id: ISSUES.overdueReport,
        title: 'Retraso en reporte Q2',
        status: IssueStatus.PENDING,
        priority: IssuePriority.HIGH,
        owner_id: USERS.maria,
        meeting_id: MEETINGS.week22,
        due_date: new Date('2026-06-01'),
        created_at: new Date('2026-05-01T09:00:00Z'),
      },
      {
        id: ISSUES.okrsUpdate,
        title: 'Actualizar OKRs del trimestre',
        status: IssueStatus.IN_PROGRESS,
        priority: IssuePriority.MEDIUM,
        owner_id: USERS.carlos,
        meeting_id: MEETINGS.week22,
        due_date: new Date('2026-07-15'),
        created_at: new Date('2026-05-10T10:00:00Z'),
      },
      {
        id: ISSUES.agendaNoTodos,
        title: 'Definir agenda de reunión',
        status: IssueStatus.PENDING,
        priority: IssuePriority.CRITICAL,
        owner_id: USERS.ana,
        meeting_id: MEETINGS.week25,
        due_date: new Date('2026-06-15'),
        created_at: new Date('2026-05-05T08:00:00Z'),
      },
      {
        id: ISSUES.resolved,
        title: 'Cerrar acción de cultura',
        status: IssueStatus.RESOLVED,
        priority: IssuePriority.LOW,
        owner_id: USERS.maria,
        meeting_id: MEETINGS.week25,
        due_date: new Date('2026-05-20'),
        resolution: 'Completado en reunión de la semana 24',
        created_at: new Date('2026-04-20T11:00:00Z'),
      },
      {
        id: ISSUES.hiring,
        title: 'Seguimiento proceso de hiring',
        status: IssueStatus.PENDING,
        priority: IssuePriority.LOW,
        owner_id: USERS.carlos,
        meeting_id: MEETINGS.week25,
        due_date: new Date('2026-08-01'),
        created_at: new Date('2026-06-01T14:00:00Z'),
      },
    ],
  });

  await prisma.todo.createMany({
    data: [
      // overdueReport: 2/4 completados
      { issue_id: ISSUES.overdueReport, done: true },
      { issue_id: ISSUES.overdueReport, done: true },
      { issue_id: ISSUES.overdueReport, done: false },
      { issue_id: ISSUES.overdueReport, done: false },
      // okrsUpdate: 3/3 completados
      { issue_id: ISSUES.okrsUpdate, done: true },
      { issue_id: ISSUES.okrsUpdate, done: true },
      { issue_id: ISSUES.okrsUpdate, done: true },
      // agendaNoTodos: sin to-do's
      // resolved: 1/1 completado
      { issue_id: ISSUES.resolved, done: true },
      // hiring: 0/2 completados
      { issue_id: ISSUES.hiring, done: false },
      { issue_id: ISSUES.hiring, done: false },
    ],
  });

  console.log('Seed completado. Casos de prueba:');
  console.log('  - overdueReport: PENDING, vencido → days_delayed > 0, todos 2/4');
  console.log('  - okrsUpdate: IN_PROGRESS, due_date futura → days_delayed 0, todos 3/3');
  console.log('  - agendaNoTodos: PENDING CRITICAL, sin todos → 0/0');
  console.log('  - resolved: RESOLVED con due_date pasada → days_delayed 0');
  console.log('  - hiring: PENDING, due_date futura → days_delayed 0, todos 0/2');
  console.log('');
  console.log('Filtros de ejemplo:');
  console.log(`  owner_id=${USERS.maria}`);
  console.log('  week_number=22');
  console.log('  status=RESOLVED');
  console.log('  priority=CRITICAL');
}

main()
  .catch((error) => {
    console.error('Error en seed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
