import type {
  ApplicationPriority,
  ApplicationStatus,
} from "../types/application";

const statusLabels: Record<ApplicationStatus, string> = {
  new: "Новая",
  in_progress: "В работе",
  done: "Готово",
};

const priorityLabels: Record<ApplicationPriority, string> = {
  low: "Низкий",
  normal: "Обычный",
  high: "Высокий",
};

interface StatusBadgeProps {
  status: ApplicationStatus;
}

interface PriorityBadgeProps {
  priority: ApplicationPriority;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return <span className={`badge status-${status}`}>{statusLabels[status]}</span>;
}

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  return (
    <span className={`badge priority-${priority}`}>
      {priorityLabels[priority]}
    </span>
  );
}
