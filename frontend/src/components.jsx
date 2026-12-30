import { useEffect, useRef } from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  X,
  CalendarDays,
} from "lucide-react";
export function Modal({ title, children, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className="modal"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="flex items-center justify-between gap-4 mb-5">
        <h2>{title}</h2>
        <button
          aria-label="Close dialog"
          className="icon-button"
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export const Status = ({ value }) => (
  <span className={`badge ${value?.toLowerCase()}`}>
    {value?.toLowerCase()}
  </span>
);
export function Loading() {
  return (
    <div role="status" aria-label="Loading" className="space-y-4">
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-24 bg-slate-100 rounded-xl animate-pulse" />
      ))}
    </div>
  );
}
export function ErrorState({ message, retry }) {
  return (
    <div role="alert" className="empty">
      <AlertCircle className="mx-auto mb-3 text-red-500" />
      <p>{message}</p>
      {retry && (
        <button className="btn mt-4" onClick={retry}>
          Try again
        </button>
      )}
    </div>
  );
}
export function Empty({
  title = "No events found",
  text = "Try a different search or create your first event.",
}) {
  return (
    <div className="empty">
      <CalendarDays className="mx-auto mb-3 text-slate-400" size={36} />
      <h3>{title}</h3>
      <p className="muted mt-1">{text}</p>
    </div>
  );
}
export function Pagination({ pagination, onPage }) {
  if (!pagination || pagination.totalPages < 2) return null;
  return (
    <div className="flex items-center justify-between mt-5 text-sm">
      <span className="muted">
        Page {pagination.page} of {pagination.totalPages} · {pagination.total}{" "}
        events
      </span>
      <div className="flex gap-2">
        <button
          className="btn"
          disabled={pagination.page <= 1}
          onClick={() => onPage(pagination.page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={16} />
        </button>
        <button
          className="btn"
          disabled={pagination.page >= pagination.totalPages}
          onClick={() => onPage(pagination.page + 1)}
          aria-label="Next page"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
export const Field = ({ label, error, children }) => (
  <label className="field">
    <span>{label}</span>
    {children}
    {error && <small className="text-red-600">{error}</small>}
  </label>
);
export function PageHeader({
  eyebrow = "EVENT WORKSPACE",
  title,
  description,
  action,
}) {
  return (
    <div className="page-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {description && <p className="muted mt-2">{description}</p>}
      </div>
      {action}
    </div>
  );
}
export const formatDate = (date, timezone) =>
  new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: timezone,
  }).format(new Date(date));
export function flattenCategories(tree, depth = 0) {
  return tree.flatMap((node) => [
    { ...node, label: `${"— ".repeat(depth)}${node.name}` },
    ...flattenCategories(node.children || [], depth + 1),
  ]);
}
