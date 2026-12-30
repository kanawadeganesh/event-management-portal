import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Trash2,
  Plus,
  ArrowUpRight,
} from "lucide-react";
import { api, errorMessage } from "../api";
import {
  Loading,
  ErrorState,
  PageHeader,
  Status,
  formatDate,
  Empty,
} from "../components";
import { useAuth, useTimezone } from "../state";
export default function Dashboard() {
  const { user } = useAuth();
  const timezone = useTimezone();
  const query = useQuery({
    queryKey: ["stats", timezone],
    queryFn: async () =>
      (
        await api.get("/admin/dashboard/stats", {
          params: { timezone },
        })
      ).data.data,
    refetchInterval: 30000,
  });
  if (query.isPending) return <Loading />;
  if (query.isError)
    return (
      <ErrorState message={errorMessage(query.error)} retry={query.refetch} />
    );
  const stats = query.data,
    cards = [
      ["Total events", stats.total, CalendarDays, "indigo"],
      ["Published", stats.published, CheckCircle2, "green"],
      ["Waiting to publish", stats.waiting, Clock, "amber"],
      ["Deleted", stats.deleted, Trash2, "slate"],
    ];
  return (
    <>
      <PageHeader
        eyebrow="WORKSPACE OVERVIEW"
        title={`Welcome back, ${user.name.split(" ")[0]}`}
        description="Here’s what’s happening across your event workspace."
        action={
          <Link to="/events/create" className="btn primary">
            <Plus size={18} />
            Create event
          </Link>
        }
      />
      <div className="stats-grid">
        {cards.map(([label, value, Icon, color]) => (
          <div key={label} className="stat-card">
            <div className="flex justify-between items-center">
              <span className="muted text-sm">{label}</span>
              <span className={`stat-icon ${color}`}>
                <Icon size={19} />
              </span>
            </div>
            <p className="text-3xl font-semibold tracking-tight mt-5">
              {value}
            </p>
          </div>
        ))}
      </div>
      <section className="panel mt-7">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2>Recently created events</h2>
            <p className="muted text-sm mt-1">
              The latest additions to your calendar.
            </p>
          </div>
          <Link
            className="text-indigo-600 text-sm flex gap-2 items-center shrink-0"
            to="/admin/events"
          >
            View all
            <ArrowUpRight size={16} />
          </Link>
        </div>
        {stats.recent.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Organizer</th>
                  <th>Publish time</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {stats.recent.map((event) => (
                  <tr key={event.id}>
                    <td>
                      <Link
                        to={`/admin/events/${event.id}`}
                        className="font-medium"
                      >
                        {event.title}
                      </Link>
                      <p className="muted text-xs mt-1">
                        {event.category.name}
                      </p>
                    </td>
                    <td>{event.user.name}</td>
                    <td className="whitespace-nowrap">
                      {formatDate(event.publishAt, timezone)}
                    </td>
                    <td>
                      <Status value={event.status} />
                    </td>
                    <td>
                      <Link
                        aria-label={`View ${event.title}`}
                        to={`/admin/events/${event.id}`}
                      >
                        <ArrowUpRight size={17} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty />
        )}
      </section>
      <div className="panel mt-6 flex flex-wrap gap-4 items-center justify-between">
        <div>
          <h2>Organize with categories</h2>
          <p className="muted text-sm mt-1">
            {stats.categories} categories keep every event easy to find.
          </p>
        </div>
        <Link to="/admin/categories" className="btn">
          Manage categories
          <ArrowUpRight size={16} />
        </Link>
      </div>
    </>
  );
}
