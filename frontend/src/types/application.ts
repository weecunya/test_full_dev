export type ApplicationStatus = "new" | "in_progress" | "done";
export type ApplicationPriority = "low" | "normal" | "high";

export interface Application {
  id: number;
  title: string;
  description: string | null;
  status: ApplicationStatus;
  priority: ApplicationPriority;
  created_at: string;
  updated_at: string;
}

export type ApplicationSort =
  | "created_at_desc"
  | "created_at_asc"
  | "priority_desc"
  | "priority_asc";

export interface ApplicationCreate {
  title: string;
  description?: string | null;
  status: ApplicationStatus;
  priority: ApplicationPriority;
}

export type ApplicationUpdate = Partial<ApplicationCreate>;

export interface ApplicationListParams {
  status?: ApplicationStatus | "";
  priority?: ApplicationPriority | "";
  search?: string;
  sort?: ApplicationSort;
  limit?: number;
  offset?: number;
}

export interface ApplicationListResponse {
  items: Application[];
  total: number;
  limit: number;
  offset: number;
}
