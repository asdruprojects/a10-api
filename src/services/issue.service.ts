import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { IssueFilters, IssueListRow } from '../types/issue.types';

function buildWhereClause(filters: IssueFilters): Prisma.Sql {
  const conditions: Prisma.Sql[] = [];

  if (filters.status) {
    conditions.push(Prisma.sql`i.status = ${filters.status}::"IssueStatus"`);
  }

  if (filters.priority) {
    conditions.push(Prisma.sql`i.priority = ${filters.priority}::"IssuePriority"`);
  }

  if (filters.owner_id) {
    conditions.push(Prisma.sql`i.owner_id = ${filters.owner_id}`);
  }

  if (filters.week_number !== undefined) {
    conditions.push(Prisma.sql`m.week_number = ${filters.week_number}`);
  }

  if (conditions.length === 0) {
    return Prisma.empty;
  }

  return Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}`;
}

export async function getIssues(filters: IssueFilters): Promise<IssueListRow[]> {
  const whereClause = buildWhereClause(filters);

  const rows = await prisma.$queryRaw<IssueListRow[]>`
    SELECT
      i.id,
      i.title,
      i.status::text,
      i.priority::text,
      i.owner_id,
      u.name AS owner_name,
      i.due_date,
      i.resolution,
      i.meeting_id,
      m.week_number,
      COALESCE(COUNT(t.id), 0)::int AS todos_total,
      COALESCE(COUNT(t.id) FILTER (WHERE t.done = true), 0)::int AS todos_completed,
      CASE
        WHEN i.due_date < CURRENT_DATE AND i.status != 'RESOLVED'
        THEN (CURRENT_DATE - i.due_date)::int
        ELSE 0
      END AS days_delayed,
      i.created_at
    FROM issues i
    INNER JOIN users u ON u.id = i.owner_id
    LEFT JOIN meetings m ON m.id = i.meeting_id
    LEFT JOIN todos t ON t.issue_id = i.id
    ${whereClause}
    GROUP BY
      i.id,
      i.title,
      i.status,
      i.priority,
      i.owner_id,
      u.name,
      i.due_date,
      i.resolution,
      i.meeting_id,
      m.week_number,
      i.created_at
    ORDER BY
      CASE WHEN i.status = 'RESOLVED' THEN 1 ELSE 0 END ASC,
      i.created_at ASC
  `;

  return rows;
}
