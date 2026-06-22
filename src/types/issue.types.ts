export interface IssueFilters {
  status?: string;
  priority?: string;
  owner_id?: string;
  week_number?: number;
}

/** Resultado tipado de la query SQL cruda en issue.service */
export interface IssueListRow {
  id: string;
  title: string;
  status: string;
  priority: string;
  owner_id: string;
  owner_name: string;
  due_date: Date | null;
  resolution: string | null;
  meeting_id: string | null;
  week_number: number | null;
  todos_total: number;
  todos_completed: number;
  days_delayed: number;
  created_at: Date;
}

export interface IssueListItem extends IssueListRow {}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
}
