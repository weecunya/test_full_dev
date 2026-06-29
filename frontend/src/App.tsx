import { useCallback, useEffect, useMemo, useState } from "react";
import {
  createApplication,
  deleteApplication,
  getApplications,
  updateApplication,
} from "./api/applications";
import { loginAdmin } from "./api/auth";
import { AdminLogin } from "./components/AdminLogin";
import { ApplicationForm } from "./components/ApplicationForm";
import { ApplicationList } from "./components/ApplicationList";
import type {
  Application,
  ApplicationCreate,
  ApplicationPriority,
  ApplicationSort,
  ApplicationStatus,
} from "./types/application";
import "./styles.css";

const ADMIN_TOKEN_STORAGE_KEY = "adminToken";
const PAGE_SIZE = 5;

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Неизвестная ошибка.";
}

export default function App() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [total, setTotal] = useState(0);
  const [editingApplication, setEditingApplication] =
    useState<Application | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(() =>
    localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY),
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | "">("");
  const [priorityFilter, setPriorityFilter] =
    useState<ApplicationPriority | "">("");
  const [sort, setSort] = useState<ApplicationSort>("created_at_desc");
  const [offset, setOffset] = useState(0);

  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const canGoPrevious = offset > 0;
  const canGoNext = offset + PAGE_SIZE < total;

  const listParams = useMemo(
    () => ({
      search,
      status: statusFilter,
      priority: priorityFilter,
      sort,
      limit: PAGE_SIZE,
      offset,
    }),
    [offset, priorityFilter, search, sort, statusFilter],
  );

  const loadApplications = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await getApplications(listParams);
      setApplications(data.items);
      setTotal(data.total);
    } catch (caughtError) {
      setError(getErrorMessage(caughtError));
    } finally {
      setIsLoading(false);
    }
  }, [listParams]);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  function resetPagination() {
    setOffset(0);
  }

  async function handleSubmit(payload: ApplicationCreate) {
    setIsSubmitting(true);
    setError(null);

    try {
      if (editingApplication) {
        await updateApplication(editingApplication.id, payload);
      } else {
        await createApplication(payload);
        resetPagination();
      }

      setEditingApplication(null);
      await loadApplications();
    } catch (caughtError) {
      setError(getErrorMessage(caughtError));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleAdminLogin(username: string, password: string) {
    setError(null);

    try {
      const response = await loginAdmin({ username, password });
      localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, response.token);
      setAdminToken(response.token);
    } catch (caughtError) {
      setError(getErrorMessage(caughtError));
    }
  }

  function handleAdminLogout() {
    localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
    setAdminToken(null);
  }

  async function handleDelete(id: number) {
    setError(null);

    if (!adminToken) {
      setError("Удаление доступно только администратору.");
      return;
    }

    try {
      await deleteApplication(id, adminToken);
      if (editingApplication?.id === id) {
        setEditingApplication(null);
      }
      await loadApplications();
    } catch (caughtError) {
      setError(getErrorMessage(caughtError));
    }
  }

  async function handleStatusChange(id: number, status: ApplicationStatus) {
    setError(null);

    const application = applications.find((item) => item.id === id);
    if (!application || application.status === status) {
      return;
    }

    if (application.status === "done") {
      setError("Заявку в статусе done нельзя редактировать.");
      return;
    }

    try {
      await updateApplication(id, { status });
      await loadApplications();
    } catch (caughtError) {
      setError(getErrorMessage(caughtError));
      await loadApplications();
    }
  }

  function handleEdit(application: Application) {
    if (application.status === "done") {
      setError("Заявку в статусе done нельзя редактировать.");
      return;
    }

    setEditingApplication(application);
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <span className="eyebrow">Внутренний сервис</span>
          <h1>Учет заявок</h1>
        </div>
        <div className="header-actions">
          <AdminLogin
            isAdmin={Boolean(adminToken)}
            onLogin={handleAdminLogin}
            onLogout={handleAdminLogout}
          />
          <button className="button secondary" type="button" onClick={loadApplications}>
            Обновить
          </button>
        </div>
      </header>

      {error && (
        <div className="alert" role="alert">
          {error}
        </div>
      )}

      <div className="workspace">
        <ApplicationForm
          editingApplication={editingApplication}
          isSubmitting={isSubmitting}
          onSubmit={handleSubmit}
          onCancelEdit={() => setEditingApplication(null)}
        />

        <section className="list-column">
          <div className="toolbar">
            <label className="field">
              <span>Поиск</span>
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  resetPagination();
                }}
                placeholder="Название или описание"
              />
            </label>

            <label className="field">
              <span>Статус</span>
              <select
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value as ApplicationStatus | "");
                  resetPagination();
                }}
              >
                <option value="">Все</option>
                <option value="new">Новая</option>
                <option value="in_progress">В работе</option>
                <option value="done">Готово</option>
              </select>
            </label>

            <label className="field">
              <span>Приоритет</span>
              <select
                value={priorityFilter}
                onChange={(event) => {
                  setPriorityFilter(
                    event.target.value as ApplicationPriority | "",
                  );
                  resetPagination();
                }}
              >
                <option value="">Все</option>
                <option value="high">Высокий</option>
                <option value="normal">Обычный</option>
                <option value="low">Низкий</option>
              </select>
            </label>

            <label className="field">
              <span>Сортировка</span>
              <select
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value as ApplicationSort);
                  resetPagination();
                }}
              >
                <option value="created_at_desc">Сначала новые</option>
                <option value="created_at_asc">Сначала старые</option>
                <option value="priority_desc">Приоритет выше</option>
                <option value="priority_asc">Приоритет ниже</option>
              </select>
            </label>
          </div>

          <ApplicationList
            applications={applications}
            isLoading={isLoading}
            canDelete={Boolean(adminToken)}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onStatusChange={handleStatusChange}
          />

          <div className="pagination">
            <span>
              Страница {currentPage} из {totalPages}. Всего: {total}
            </span>
            <div>
              <button
                className="button secondary"
                type="button"
                disabled={!canGoPrevious}
                onClick={() => setOffset((current) => Math.max(0, current - PAGE_SIZE))}
              >
                Назад
              </button>
              <button
                className="button secondary"
                type="button"
                disabled={!canGoNext}
                onClick={() => setOffset((current) => current + PAGE_SIZE)}
              >
                Вперед
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
