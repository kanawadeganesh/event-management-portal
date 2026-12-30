import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import {
  Plus,
  ChevronRight,
  ChevronDown,
  Folder,
  FolderOpen,
} from "lucide-react";
import { api, errorMessage } from "../api";
import {
  PageHeader,
  Loading,
  ErrorState,
  Empty,
  Modal,
  Field,
  flattenCategories,
} from "../components";
import { useToast } from "../state";
function CategoryNode({ node, onAdd, depth = 0 }) {
  const [open, setOpen] = useState(true),
    hasChildren = node.children.length > 0;
  return (
    <div>
      <div
        className="category-row"
        style={{ paddingLeft: `min(${depth * 22 + 4}px, 35%)` }}
      >
        <button
          className="icon-button"
          disabled={!hasChildren}
          aria-label={`${open ? "Collapse" : "Expand"} ${node.name}`}
          onClick={() => setOpen(!open)}
        >
          {hasChildren ? (
            open ? (
              <ChevronDown size={16} />
            ) : (
              <ChevronRight size={16} />
            )
          ) : (
            <span className="w-4" />
          )}
        </button>
        {open && hasChildren ? (
          <FolderOpen className="text-indigo-500" size={19} />
        ) : (
          <Folder className="text-slate-400" size={19} />
        )}
        <span className="flex-1 text-sm font-medium">{node.name}</span>
        <span className="muted text-xs hidden sm:inline">
          {node.children.length}{" "}
          {node.children.length === 1 ? "subcategory" : "subcategories"}
        </span>
        <button
          className="icon-button text-indigo-600"
          aria-label={`Add subcategory under ${node.name}`}
          onClick={() => onAdd(node.id)}
        >
          <Plus size={17} />
        </button>
      </div>
      {open &&
        node.children.map((child) => (
          <CategoryNode
            key={child.id}
            node={child}
            onAdd={onAdd}
            depth={depth + 1}
          />
        ))}
    </div>
  );
}
function CategoryForm({ parentId, categories, onClose }) {
  const client = useQueryClient(),
    toast = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues: { name: "", parentId: parentId || "" } });
  const mutation = useMutation({
    mutationFn: (data) =>
      api.post("/admin/categories", {
        ...data,
        parentId: data.parentId || null,
      }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["categories"] });
      client.invalidateQueries({ queryKey: ["stats"] });
      toast("Category created successfully.");
      onClose();
    },
  });
  return (
    <form
      className="space-y-5"
      onSubmit={handleSubmit((data) => mutation.mutate(data))}
    >
      <Field label="Category name" error={errors.name?.message}>
        <input
          autoFocus
          maxLength={100}
          placeholder="e.g. Web Development"
          {...register("name", {
            setValueAs: (value) => value.trim(),
            required: "Name is required.",
            maxLength: 100,
          })}
        />
      </Field>
      <Field label="Parent category">
        <select {...register("parentId")}>
          <option value="">None (root category)</option>
          {flattenCategories(categories).map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </Field>
      {mutation.isError && (
        <p role="alert" className="error-banner">
          {errorMessage(mutation.error)}
        </p>
      )}
      <div className="flex justify-end gap-3">
        <button type="button" className="btn" onClick={onClose}>
          Cancel
        </button>
        <button className="btn primary" disabled={mutation.isPending}>
          {mutation.isPending ? "Adding…" : "Add category"}
        </button>
      </div>
    </form>
  );
}
export default function Categories() {
  const [adding, setAdding] = useState(null);
  const query = useQuery({
    queryKey: ["categories"],
    queryFn: async () => (await api.get("/admin/categories")).data.data,
  });
  return (
    <>
      <PageHeader
        title="Categories"
        description="Use the plus beside any category to add a subcategory."
        action={
          <button className="btn primary" onClick={() => setAdding("")}>
            <Plus size={18} />
            Add category
          </button>
        }
      />
      <div className="panel">
        <div className="flex justify-between items-center border-b pb-5 mb-3">
          <h2>Category hierarchy</h2>
          <span className="muted text-sm">
            {query.data ? flattenCategories(query.data).length : "—"} categories
          </span>
        </div>
        {query.isPending ? (
          <Loading />
        ) : query.isError ? (
          <ErrorState
            message={errorMessage(query.error)}
            retry={query.refetch}
          />
        ) : query.data.length ? (
          query.data.map((node) => (
            <CategoryNode key={node.id} node={node} onAdd={setAdding} />
          ))
        ) : (
          <Empty
            title="No categories yet"
            text="Add a root category to get started."
          />
        )}
      </div>
      {adding !== null && (
        <Modal title="Add a category" onClose={() => setAdding(null)}>
          <CategoryForm
            parentId={adding}
            categories={query.data || []}
            onClose={() => setAdding(null)}
          />
        </Modal>
      )}
    </>
  );
}
