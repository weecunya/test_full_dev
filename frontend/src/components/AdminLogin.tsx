import { FormEvent, useState } from "react";

interface AdminLoginProps {
  isAdmin: boolean;
  onLogin: (username: string, password: string) => Promise<void>;
  onLogout: () => void;
}

export function AdminLogin({ isAdmin, onLogin, onLogout }: AdminLoginProps) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      await onLogin(username, password);
      setPassword("");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isAdmin) {
    return (
      <div className="admin-panel">
        <div>
          <strong>Администратор</strong>
          <span>Удаление заявок доступно</span>
        </div>
        <button className="button secondary" type="button" onClick={onLogout}>
          Выйти
        </button>
      </div>
    );
  }

  return (
    <form className="admin-panel" onSubmit={handleSubmit}>
      <label>
        <span>Логин</span>
        <input
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          autoComplete="username"
        />
      </label>
      <label>
        <span>Пароль</span>
        <input
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          type="password"
          autoComplete="current-password"
          placeholder="admin"
        />
      </label>
      <button className="button secondary" type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Вход..." : "Войти"}
      </button>
    </form>
  );
}
