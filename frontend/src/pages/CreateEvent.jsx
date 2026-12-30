import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, Link } from "react-router-dom";
import { UploadCloud, X, Info, ArrowLeft } from "lucide-react";
import { api, timezones, errorMessage } from "../api";
import {
  PageHeader,
  Field,
  flattenCategories,
  ErrorState,
  Loading,
} from "../components";
import { useToast, useTimezone } from "../state";
function ImagePreview({ file, onRemove }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const value = URL.createObjectURL(file);
    setUrl(value);
    return () => URL.revokeObjectURL(value);
  }, [file]);
  return (
    <div className="relative">
      <img
        className="w-full h-28 object-cover rounded-lg"
        src={url || undefined}
        alt={file.name}
      />
      <button
        type="button"
        aria-label={`Remove ${file.name}`}
        className="absolute top-1 right-1 p-1 bg-white rounded-full"
        onClick={onRemove}
      >
        <X size={15} />
      </button>
    </div>
  );
}
export default function CreateEvent() {
  const navigate = useNavigate(),
    timezone = useTimezone(),
    toast = useToast(),
    client = useQueryClient();
  const [files, setFiles] = useState([]),
    [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { timezone } });
  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: async () => (await api.get("/categories")).data.data,
  });
  function addFiles(event) {
    const selected = Array.from(event.target.files);
    event.target.value = "";
    if (files.length + selected.length > 10)
      return setError("Choose at most 10 images.");
    if (
      selected.some(
        (file) =>
          !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
          file.size > 5 * 1024 * 1024,
      )
    )
      return setError(
        "Choose JPEG, PNG or WebP images, each no larger than 5 MB.",
      );
    setError("");
    setFiles((previous) => [...previous, ...selected]);
  }
  async function submit(values) {
    setError("");
    const form = new FormData();
    Object.entries(values).forEach(([key, value]) => form.append(key, value));
    files.forEach((file) => form.append("photos", file));
    try {
      const response = await api.post("/events", form);
      client.invalidateQueries({ queryKey: ["events"] });
      client.invalidateQueries({ queryKey: ["stats"] });
      toast("Event created successfully.");
      navigate(`/events/${response.data.data.id}`);
    } catch (e) {
      setError(errorMessage(e));
    }
  }
  if (categories.isPending) return <Loading />;
  if (categories.isError)
    return (
      <ErrorState
        message={errorMessage(categories.error)}
        retry={categories.refetch}
      />
    );
  return (
    <>
      <Link
        to="/events/my-events"
        className="inline-flex gap-2 text-sm text-slate-500 mb-5"
      >
        <ArrowLeft size={16} />
        My events
      </Link>
      <PageHeader
        title="Create an event"
        description="Your event will appear in Discover events at the scheduled time."
      />
      <form onSubmit={handleSubmit(submit)} className="create-layout">
        <div className="space-y-6">
          <section className="panel">
            <h2>Event details</h2>
            <p className="muted text-sm mt-1 mb-6">
              Give your event a name and a little context.
            </p>
            <div className="space-y-5">
              <Field label="Event title" error={errors.title?.message}>
                <input
                  placeholder="e.g. Community Design Meetup"
                  maxLength={200}
                  {...register("title", {
                    setValueAs: (value) => value.trim(),
                    required: "Title is required.",
                    minLength: {
                      value: 3,
                      message: "Use at least 3 characters.",
                    },
                    maxLength: 200,
                  })}
                />
              </Field>
              <Field label="Description" error={errors.description?.message}>
                <textarea
                  rows={5}
                  maxLength={10000}
                  placeholder="What can people look forward to?"
                  {...register("description", {
                    setValueAs: (value) => value.trim(),
                    required: "Description is required.",
                    minLength: {
                      value: 10,
                      message: "Use at least 10 characters.",
                    },
                    maxLength: 10000,
                  })}
                />
              </Field>
              <Field label="Category" error={errors.categoryId?.message}>
                <select
                  {...register("categoryId", {
                    required: "Select a category.",
                  })}
                >
                  <option value="">Select a category</option>
                  {flattenCategories(categories.data).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </section>
          <section className="panel">
            <h2>Event photos</h2>
            <p className="muted text-sm mt-1 mb-5">
              Set the scene with up to 10 images.
            </p>
            <label className="upload-zone">
              <UploadCloud size={30} className="text-indigo-500" />
              <span className="font-medium text-sm">
                Click to upload photos
              </span>
              <span className="muted text-xs">
                JPEG, PNG or WebP · Up to 5 MB each
              </span>
              <input
                className="sr-only"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={addFiles}
              />
            </label>
            {files.length > 0 && (
              <div className="grid grid-cols-3 gap-3 mt-4">
                {files.map((file, index) => (
                  <ImagePreview
                    key={`${file.name}-${index}`}
                    file={file}
                    onRemove={() =>
                      setFiles((items) => items.filter((_, i) => i !== index))
                    }
                  />
                ))}
              </div>
            )}
          </section>
        </div>
        <div>
          <section className="panel">
            <h2>Publishing schedule</h2>
            <p className="muted text-sm mt-1 mb-6">
              Choose when your event goes live.
            </p>
            <div className="space-y-5">
              <Field label="Publish date" error={errors.publishDate?.message}>
                <input
                  type="date"
                  {...register("publishDate", { required: "Select a date." })}
                />
              </Field>
              <Field label="Publish time" error={errors.publishTime?.message}>
                <input
                  type="time"
                  {...register("publishTime", { required: "Select a time." })}
                />
              </Field>
              <Field label="Timezone" error={errors.timezone?.message}>
                <select
                  {...register("timezone", { required: "Select a timezone." })}
                >
                  {timezones.map((zone) => (
                    <option key={zone}>{zone}</option>
                  ))}
                </select>
              </Field>
              <div className="info-box">
                <Info size={18} className="shrink-0" />
                <p>
                  Publishing is synchronized globally. Times that are skipped or
                  repeated during daylight saving changes must be adjusted.
                </p>
              </div>
              {error && (
                <p className="error-banner" role="alert">
                  {error}
                </p>
              )}
              <button
                className="btn primary w-full justify-center"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Creating event…" : "Create event"}
              </button>
              <Link
                className="btn w-full justify-center"
                to="/events/my-events"
              >
                Cancel
              </Link>
            </div>
          </section>
        </div>
      </form>
    </>
  );
}
