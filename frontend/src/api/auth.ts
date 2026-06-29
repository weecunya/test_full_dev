const API_URL = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000";

interface LoginPayload {
  username: string;
  password: string;
}

interface LoginResponse {
  token: string;
  token_type: "bearer";
}

export async function loginAdmin(payload: LoginPayload): Promise<LoginResponse> {
  let response: Response;

  try {
    response = await fetch(`${API_URL}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error("Backend недоступен. Проверьте, что сервер запущен.");
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.detail ?? "Не удалось войти как администратор.");
  }

  return response.json() as Promise<LoginResponse>;
}
