import type {
  Application,
  ApplicationCreate,
  ApplicationListParams,
  ApplicationListResponse,
  ApplicationUpdate,
} from "../types/application";

const API_URL = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000";
const APPLICATIONS_URL = `${API_URL}/api/applications`;

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(url, {
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
      ...options,
    });
  } catch {
    throw new Error("Backend недоступен. Проверьте, что сервер запущен.");
  }

  if (!response.ok) {
    let message = `Ошибка запроса: ${response.status}`;

    try {
      const body = await response.json();
      if (typeof body.detail === "string") {
        message = body.detail;
      } else if (Array.isArray(body.detail)) {
        message = body.detail
          .map((item: { msg?: string }) => item.msg)
          .filter(Boolean)
          .join("; ");
      }
    } catch {
      message = response.statusText || message;
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

function buildApplicationListUrl(params: ApplicationListParams): string {
  const url = new URL(APPLICATIONS_URL);

  if (params.status) {
    url.searchParams.set("status", params.status);
  }
  if (params.priority) {
    url.searchParams.set("priority", params.priority);
  }
  if (params.search?.trim()) {
    url.searchParams.set("search", params.search.trim());
  }
  if (params.sort) {
    url.searchParams.set("sort", params.sort);
  }
  if (params.limit) {
    url.searchParams.set("limit", String(params.limit));
  }
  if (params.offset !== undefined) {
    url.searchParams.set("offset", String(params.offset));
  }

  return url.toString();
}

export function getApplications(
  params: ApplicationListParams = {},
): Promise<ApplicationListResponse> {
  return request<ApplicationListResponse>(buildApplicationListUrl(params));
}

export function getApplication(id: number): Promise<Application> {
  return request<Application>(`${APPLICATIONS_URL}/${id}`);
}

export function createApplication(
  payload: ApplicationCreate,
): Promise<Application> {
  return request<Application>(APPLICATIONS_URL, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateApplication(
  id: number,
  payload: ApplicationUpdate,
): Promise<Application> {
  return request<Application>(`${APPLICATIONS_URL}/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteApplication(
  id: number,
  adminToken: string,
): Promise<Application> {
  return request<Application>(`${APPLICATIONS_URL}/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${adminToken}`,
    },
  });
}
