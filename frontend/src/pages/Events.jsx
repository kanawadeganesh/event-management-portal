import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  Plus,
  Search,
  RotateCcw,
  Trash2,
  Clock,
  Images,
  ArrowUpRight,
} from "lucide-react";
import { api, errorMessage, mediaUrl } from "../api";
import {
  PageHeader,
  Loading,
  ErrorState,
  Empty,
  Status,
  Pagination,
  Modal,
  formatDate,
  flattenCategories,
} from "../components";
import { useAuth, useToast, useTimezone } from "../state";
export default function Events({ admin = false, mine = false }) {
  const { user } = useAuth(),
    timezone = useTimezone(),
    toast = useToast(),
    client = useQueryClient();
  const [search, setSearch] = useState(""),
    [debounced, setDebounced] = useState(""),
    [status, setStatus] = useState("all"),
    [page, setPage] = useState(1),
    [categoryId, setCategory] = useState(""),
    [sort, setSort] = useState("desc"),
    [confirm, setConfirm] = useState(null);
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);
  const path = admin ? "/admin/events" : mine ? "/events/my-events" : "/events";
  const query = useQuery({
    queryKey: [
      "events",
      path,
      debounced,
      status,
      page,
      categoryId,
      sort,
      timezone,
    ],
    queryFn: async () =>
      (
        await api.get(path, {
          params: {
            search: debounced || undefined,
            status: admin ? status : undefined,
            page,
            limit: 9,
            timezone,
            categoryId: categoryId || undefined,
            sort,
          },
        })
      ).data,
    refetchInterval: 30000,
  });
  const totalPages = query.data?.pagination.totalPages;
  useEffect(() => {
    if (totalPages !== undefined && page > Math.max(1, totalPages))
      setPage(Math.max(1, totalPages));
  }, [totalPages, page]);
  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: async () => (await api.get("/categories")).data.data,
  });
  const action = useMutation({
    mutationFn: async ({ event, type }) => {
      const prefix = admin ? "/admin/events" : "/events";
      if (type === "restore") return api.patch(`${prefix}/${event.id}/restore`);
      return api.delete(
        `${prefix}/${event.id}${type === "permanent" ? "/permanent" : ""}`,
      );
    },
    onSuccess: (_, { event, type }) => {
      setConfirm(null);
      client.removeQueries({ queryKey: ["event", event.id] });
      client.invalidateQueries({ queryKey: ["events"] });
      client.invalidateQueries({ queryKey: ["stats"] });
      toast(
        type === "restore"
          ? "Event restored."
          : type === "permanent"
            ? "Event permanently deleted."
            : "Event moved to Deleted.",
      );
    },
    onError: (e) => toast(errorMessage(e)),
  });
  return (
    <>
      <PageHeader
        title={admin ? "Manage events" : mine ? "My events" : "Discover events"}
        description={
          admin
            ? "Review schedules, organizers and photos. Restore or permanently remove events from Deleted."
            : mine
              ? "Track your published, scheduled and deleted events."
              : "Browse events shared by the community."
        }
        action={
          user && (
            <Link className="btn primary" to="/events/create">
              <Plus size={18} />
              Create event
            </Link>
          )
        }
      />
      <div className="panel mb-6">
        <div className="flex flex-wrap gap-3">
          <div className="search-field flex-1 min-w-full sm:min-w-48">
            <Search size={18} />
            <input
              aria-label="Search events"
              maxLength={200}
              placeholder="Search events by title…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            aria-label="Filter category"
            className="flex-1 min-w-0 sm:flex-none sm:max-w-56"
            value={categoryId}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All categories</option>
            {flattenCategories(categories.data || []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Sort by publishing time"
            className="flex-1 min-w-0 sm:flex-none sm:max-w-44"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </select>
        </div>
        {admin && (
          <div className="tabs mt-5">
            {["all", "published", "waiting", "deleted"].map((s) => (
              <button
                key={s}
                aria-pressed={s === status}
                className={s === status ? "selected" : ""}
                onClick={() => {
                  setStatus(s);
                  setPage(1);
                }}
              >
                {s[0].toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="flex justify-between items-center mb-4">
        <h2>
          {admin
            ? "Event library"
            : mine
              ? "Your event library"
              : "Published events"}
        </h2>
        <span className="muted text-sm">
          {query.data?.pagination.total ?? "—"}{" "}
          {query.data?.pagination.total === 1 ? "event" : "events"}
        </span>
      </div>
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <ErrorState message={errorMessage(query.error)} retry={query.refetch} />
      ) : query.data.data.length === 0 ? (
        <Empty />
      ) : (
        <div className="event-grid">
          {query.data.data.map((event) => (
            <article className="event-card" key={event.id}>
              <Link
                to={`${admin ? "/admin" : ""}/events/${event.id}`}
                className="event-cover"
                aria-label={`Open ${event.title}`}
              >
                {event.media[0] ? (
                  <img
                    src={mediaUrl(event.media[0].url)}
                    alt=""
                    loading="lazy"
                  />
                ) : (
                  <div className="event-cover-empty">
                    <span>{event.category.name}</span>
                    <span className="text-5xl opacity-30">
                      {event.title.slice(0, 1)}
                    </span>
                  </div>
                )}
                {(mine || admin) && (
                  <div className="absolute top-3 left-3">
                    <Status value={event.status} />
                  </div>
                )}
                {(admin || event.media.length > 1) && (
                  <span className="absolute bottom-3 right-3 flex items-center gap-1.5 bg-slate-950/70 text-white rounded-md px-2 py-1 text-xs">
                    <Images size={14} /> {event.media.length}{" "}
                    {event.media.length === 1 ? "photo" : "photos"}
                  </span>
                )}
              </Link>
              <div className="p-5">
                <span className="eyebrow text-indigo-600">
                  {event.category.name}
                </span>
                <Link to={`${admin ? "/admin" : ""}/events/${event.id}`}>
                  <h3 className="mt-2 line-clamp-1 text-lg">{event.title}</h3>
                </Link>
                <p className="muted text-sm line-clamp-2 mt-2 min-h-10">
                  {event.description}
                </p>
                <p className="flex gap-2 text-xs text-slate-500 mt-5 items-center">
                  <Clock size={14} />
                  {event.status === "WAITING"
                    ? "Publishes"
                    : event.status === "DELETED"
                      ? "Schedule"
                      : "Published"}{" "}
                  {formatDate(event.publishAt, timezone)}
                </p>
                <div className="flex justify-between items-center border-t border-slate-100 mt-4 pt-4">
                  <span className="text-xs text-slate-500">
                    By {event.user.name}
                    {admin && (
                      <span className="block mt-1">@{event.user.username}</span>
                    )}
                  </span>
                  <div className="flex items-center gap-1">
                    {(admin || mine) && (
                      <>
                        {admin && event.status === "DELETED" ? (
                          <>
                            <button
                              aria-label={`Restore ${event.title}`}
                              className="icon-button text-emerald-600"
                              onClick={() =>
                                action.mutate({ event, type: "restore" })
                              }
                              disabled={action.isPending}
                            >
                              <RotateCcw size={16} />
                            </button>
                            <button
                              aria-label={`Permanently delete ${event.title}`}
                              className="icon-button text-red-600"
                              onClick={() =>
                                setConfirm({ event, type: "permanent" })
                              }
                            >
                              <Trash2 size={16} />
                            </button>
                          </>
                        ) : (
                          event.status !== "DELETED" && (
                            <button
                              aria-label={`Delete ${event.title}`}
                              className="icon-button text-red-500"
                              onClick={() =>
                                setConfirm({ event, type: "soft" })
                              }
                            >
                              <Trash2 size={16} />
                            </button>
                          )
                        )}
                      </>
                    )}
                    <Link
                      aria-label={`View ${event.title}`}
                      className="icon-button text-indigo-600"
                      to={`${admin ? "/admin" : ""}/events/${event.id}`}
                    >
                      <ArrowUpRight size={17} />
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      <Pagination pagination={query.data?.pagination} onPage={setPage} />
      {confirm && (
        <Modal
          title={
            confirm.type === "permanent"
              ? "Permanently delete event?"
              : "Delete this event?"
          }
          onClose={() => setConfirm(null)}
        >
          <p className="muted">
            “{confirm.event.title}”{" "}
            {confirm.type === "permanent"
              ? "and all its images will be permanently removed. This cannot be undone."
              : "will be hidden from public listings. An administrator can restore it."}
          </p>
          <div className="flex justify-end gap-3 mt-6">
            <button className="btn" onClick={() => setConfirm(null)}>
              Cancel
            </button>
            <button
              className="btn danger"
              disabled={action.isPending}
              onClick={() => action.mutate(confirm)}
            >
              {action.isPending
                ? "Deleting…"
                : confirm.type === "permanent"
                  ? "Delete permanently"
                  : "Delete event"}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
