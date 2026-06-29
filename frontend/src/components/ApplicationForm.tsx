import { FormEvent, useEffect, useState } from "react";
import type {
  Application,
  ApplicationCreate,
  ApplicationPriority,
  ApplicationStatus,
} from "../types/application";

interface ApplicationFormProps {
  editingApplication: Application | null;
  isSubmitting: boolean;
  onSubmit: (payload: ApplicationCreate) => Promise<void>;
  onCancelEdit: () => void;
}

interface FormErrors {
  title?: string;
  description?: string;
}

const initialForm: ApplicationCreate = {
  title: "",
  description: "",
  status: "new",
  priority: "normal",
};

export function ApplicationForm({
  editingApplication,
  isSubmitting,
  onSubmit,
  onCancelEdit,
}: ApplicationFormProps) {
  const [form, setForm] = useState<ApplicationCreate>(initialForm);
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (editingApplication) {
      setForm({
        title: editingApplication.title,
        description: editingApplication.description ?? "",
        status: editingApplication.status,
        priority: editingApplication.priority,
      });
    } else {
      setForm(initialForm);
    }
    setErrors({});
  }, [editingApplication]);

  function validate(): FormErrors {
    const nextErrors: FormErrors = {};
    const title = form.title.trim();
    const description = form.description ?? "";

    if (!title) {
      nextErrors.title = "Введите название заявки.";
    } else if (title.length < 3) {
      nextErrors.title = "Название должно быть не короче 3 символов.";
    } else if (title.length > 120) {
      nextErrors.title = "Название должно быть не длиннее 120 символов.";
    }

    if (description.length > 1000) {
      nextErrors.description = "Описание должно быть не длиннее 1000 символов.";
    }

    return nextErrors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    await onSubmit({
      ...form,
      title: form.title.trim(),
      description: form.description?.trim() || null,
    });

    if (!editingApplication) {
      setForm(initialForm);
    }
  }

  return (
    <form className="application-form" onSubmit={handleSubmit}>
      <div className="form-header">
        <div>
          <h2>{editingApplication ? "Редактирование" : "Новая заявка"}</h2>
          <p>Заполните данные обращения и выберите начальный статус.</p>
        </div>
        {editingApplication && (
          <button
            className="button secondary"
            type="button"
            onClick={onCancelEdit}
          >
            Отмена
          </button>
        )}
      </div>

      <label className="field">
        <span>Название</span>
        <input
          value={form.title}
          maxLength={120}
          onChange={(event) =>
            setForm((current) => ({ ...current, title: event.target.value }))
          }
          placeholder="Например: заменить монитор в переговорной"
        />
        <small>{form.title.length}/120</small>
        {errors.title && <strong className="field-error">{errors.title}</strong>}
      </label>

      <label className="field">
        <span>Описание</span>
        <textarea
          value={form.description ?? ""}
          maxLength={1000}
          onChange={(event) =>
            setForm((current) => ({
              ...current,
              description: event.target.value,
            }))
          }
          placeholder="Контекст, детали, кабинет, сроки или ответственный"
          rows={5}
        />
        <small>{form.description?.length ?? 0}/1000</small>
        {errors.description && (
          <strong className="field-error">{errors.description}</strong>
        )}
      </label>

      <div className="form-grid">
        <label className="field">
          <span>Статус</span>
          <select
            value={form.status}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                status: event.target.value as ApplicationStatus,
              }))
            }
          >
            <option value="new">Новая</option>
            <option value="in_progress">В работе</option>
            <option value="done">Готово</option>
          </select>
        </label>

        <label className="field">
          <span>Приоритет</span>
          <select
            value={form.priority}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                priority: event.target.value as ApplicationPriority,
              }))
            }
          >
            <option value="low">Низкий</option>
            <option value="normal">Обычный</option>
            <option value="high">Высокий</option>
          </select>
        </label>
      </div>

      <button className="button primary" type="submit" disabled={isSubmitting}>
        {isSubmitting
          ? "Сохранение..."
          : editingApplication
            ? "Сохранить изменения"
            : "Создать заявку"}
      </button>
    </form>
  );
}
