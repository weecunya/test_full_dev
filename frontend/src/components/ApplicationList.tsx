import type { Application, ApplicationStatus } from "../types/application";
import { PriorityBadge, StatusBadge } from "./applicationDetails";

interface ApplicationListProps {
  applications: Application[];
  isLoading: boolean;
  canDelete: boolean;
  onEdit: (application: Application) => void;
  onDelete: (id: number) => void;
  onStatusChange: (id: number, status: ApplicationStatus) => void;
}

const statusOptions: Array<{ value: ApplicationStatus; label: string }> = [
  { value: "new", label: "Новая" },
  { value: "in_progress", label: "В работе" },
  { value: "done", label: "Готово" },
];

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function ApplicationList({
  applications,
  isLoading,
  canDelete,
  onEdit,
  onDelete,
  onStatusChange,
}: ApplicationListProps) {
  if (isLoading) {
    return <div className="state-box">Загрузка заявок...</div>;
  }

  if (applications.length === 0) {
    return (
      <div className="state-box">
        <h2>Заявок не найдено</h2>
        <p>Измените фильтры или создайте новую заявку.</p>
      </div>
    );
  }

  return (
    <section className="list-section">
      <div className="section-title">
        <h2>Список заявок</h2>
        <span>{applications.length}</span>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Заявка</th>
              <th>Статус</th>
              <th>Приоритет</th>
              <th>Создана</th>
              <th>Обновлена</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {applications.map((application) => {
              const isDone = application.status === "done";

              return (
                <tr key={application.id}>
                  <td data-label="Заявка">
                    <div className="application-title">{application.title}</div>
                    {application.description && (
                      <p className="application-description">
                        {application.description}
                      </p>
                    )}
                  </td>
                  <td data-label="Статус">
                    <div className="status-cell">
                      <StatusBadge status={application.status} />
                      <select
                        value={application.status}
                        disabled={isDone}
                        title={
                          isDone
                            ? "Заявку в статусе done нельзя редактировать"
                            : "Изменить статус"
                        }
                        onChange={(event) =>
                          onStatusChange(
                            application.id,
                            event.target.value as ApplicationStatus,
                          )
                        }
                      >
                        {statusOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </td>
                  <td data-label="Приоритет">
                    <PriorityBadge priority={application.priority} />
                  </td>
                  <td data-label="Создана">
                    {formatDate(application.created_at)}
                  </td>
                  <td data-label="Обновлена">
                    {formatDate(application.updated_at)}
                  </td>
                  <td data-label="Действия">
                    <div className="actions">
                      <button
                        className="button secondary"
                        type="button"
                        onClick={() => onEdit(application)}
                        disabled={isDone}
                        title={
                          isDone
                            ? "Заявку в статусе done нельзя редактировать"
                            : "Редактировать заявку"
                        }
                      >
                        Редактировать
                      </button>
                      <button
                        className="button danger"
                        type="button"
                        onClick={() => onDelete(application.id)}
                        disabled={!canDelete || isDone}
                        title={
                          isDone
                            ? "Заявку в статусе done нельзя удалить"
                            : canDelete
                              ? "Удалить заявку"
                              : "Войдите как администратор для удаления"
                        }
                      >
                        Удалить
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
