import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Clock, User, Globe2 } from "lucide-react";
import { api, errorMessage, mediaUrl } from "../api";
import { useTimezone } from "../state";
import {
  Loading,
  ErrorState,
  PageHeader,
  Status,
  formatDate,
} from "../components";
export default function EventDetail({ admin = false }) {
  const { eventId } = useParams();
  const timezone = useTimezone();
  const query = useQuery({
    queryKey: ["event", eventId, admin, timezone],
    queryFn: async () =>
      (
        await api.get(`${admin ? "/admin" : ""}/events/${eventId}`, {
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
  const event = query.data;
  return (
    <>
      <Link
        className="inline-flex gap-2 text-sm text-slate-500 mb-6"
        to={admin ? "/admin/events" : "/events"}
      >
        <ArrowLeft size={16} />
        Back to events
      </Link>
      <PageHeader
        eyebrow={event.category.name}
        title={event.title}
        action={<Status value={event.status} />}
      />
      <div className="create-layout">
        <section className="panel">
          <h2>About this event</h2>
          <p className="mt-5 text-slate-600 leading-7 whitespace-pre-wrap break-words">
            {event.description}
          </p>
          {admin && <h3 className="mt-7">Photos ({event.media.length})</h3>}
          {event.media.length > 0 && (
            <div className="grid sm:grid-cols-2 gap-4 mt-4">
              {event.media.map((media, index) => (
                <a
                  key={media.id}
                  href={mediaUrl(media.url)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <img
                    className="w-full rounded-lg object-cover max-h-80"
                    src={mediaUrl(media.url)}
                    alt={`${event.title} photo ${index + 1}`}
                  />
                  {admin && (
                    <div className="text-sm mt-2">
                      <p className="font-medium">{media.originalName}</p>
                      <p className="text-xs muted mt-1">
                        {media.mimeType} · {(media.fileSize / 1024).toFixed(1)}{" "}
                        KB
                      </p>
                    </div>
                  )}
                </a>
              ))}
            </div>
          )}
        </section>
        <section className="panel h-fit space-y-5">
          <h2>Event information</h2>
          <div className="detail-line">
            <Clock size={18} />
            <div>
              <p className="muted text-xs">Publish time · {timezone}</p>
              <p className="text-sm mt-1">
                {formatDate(event.publishAt, timezone)}
              </p>
            </div>
          </div>
          <div className="detail-line">
            <Globe2 size={18} />
            <div>
              <p className="muted text-xs">
                Original schedule · {event.timezone}
              </p>
              <p className="text-sm mt-1">
                {formatDate(event.publishAt, event.timezone)}
              </p>
            </div>
          </div>
          <div className="detail-line">
            <User size={18} />
            <div>
              <p className="muted text-xs">Organized by</p>
              <p className="text-sm mt-1">{event.user.name}</p>
              {admin && (
                <p className="muted text-xs mt-1">
                  @{event.user.username} · {event.user.role}
                </p>
              )}
            </div>
          </div>
          <div className="border-t pt-4 text-xs text-slate-400 break-all">
            UTC: {event.publishAt}
            <br />
            Created {formatDate(event.createdAt, timezone)}
          </div>
        </section>
      </div>
    </>
  );
}
