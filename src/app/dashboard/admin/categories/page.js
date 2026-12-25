"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FolderTree, Loader2, Pencil, Plus, RefreshCw, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/page-header";
import ConfirmDialog from "@/components/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { TBody, TD, TH, THead, TR, Table, TableWrapper } from "@/components/ui/table";
import { apiFetch, uploadFile } from "@/lib/api";
import { formatDate, onImageError, resolveImage } from "@/lib/utils";

const EMPTY_FORM = { name: "", description: "", image: "", isActive: true };

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCategories = useCallback(async () => {
    try {
      const result = await apiFetch("/api/admin/categories");
      setCategories(result.categories || []);
      setError("");
    } catch (requestError) {
      setError(requestError?.message || "Could not load categories.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  async function refreshCategories() {
    setLoading(true);
    await fetchCategories();
  }

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setDialogOpen(true);
  }

  function openEdit(category) {
    setEditing(category);
    setForm({
      name: category.name || "",
      description: category.description || "",
      image: category.image || "",
      isActive: Boolean(category.isActive),
    });
    setErrors({});
    setDialogOpen(true);
  }

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: "" }));
    }
  }

  async function handleImageUpload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be 5 MB or smaller");
      return;
    }

    setUploading(true);
    try {
      const result = await uploadFile(file, "image");
      updateField("image", result.url);
      toast.success("Image uploaded");
    } catch (uploadError) {
      toast.error(uploadError?.message || "Could not upload image");
    } finally {
      setUploading(false);
    }
  }

  function validateForm() {
    const next = {};
    if (form.name.trim().length < 2) {
      next.name = "Category name must be at least 2 characters";
    }
    if (form.description.trim().length < 5) {
      next.description = "Description must be at least 5 characters";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validateForm()) return;

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        image: form.image.trim(),
        isActive: form.isActive,
      };

      if (editing) {
        await apiFetch(`/api/admin/categories/${editing.id}`, {
          method: "PATCH",
          body: payload,
        });
        toast.success("Category updated");
      } else {
        await apiFetch("/api/admin/categories", {
          method: "POST",
          body: payload,
        });
        toast.success("Category created");
      }

      setDialogOpen(false);
      await fetchCategories();
    } catch (saveError) {
      toast.error(saveError?.message || "Could not save category");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(category) {
    try {
      await apiFetch(`/api/admin/categories/${category.id}`, {
        method: "PATCH",
        body: { isActive: !category.isActive },
      });
      toast.success(category.isActive ? "Category hidden" : "Category activated");
      await fetchCategories();
    } catch (toggleError) {
      toast.error(toggleError?.message || "Could not update category status");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/admin/categories/${deleteTarget.id}`, {
        method: "DELETE",
      });
      toast.success("Category deleted");
      setDeleteTarget(null);
      await fetchCategories();
    } catch (deleteError) {
      toast.error(deleteError?.message || "Could not delete category");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Categories"
        description="Organize marketplace listings into clear categories. Categories that still contain listings cannot be deleted."
        actions={
          <>
            <Button variant="outline" onClick={refreshCategories} disabled={loading}>
              <RefreshCw className={loading ? "animate-spin" : ""} aria-hidden="true" />
              Refresh
            </Button>
            <Button onClick={openCreate}>
              <Plus aria-hidden="true" />
              Add category
            </Button>
          </>
        }
      />

      {error ? (
        <ErrorState title="Could not load categories" message={error} onRetry={refreshCategories} />
      ) : loading ? (
        <div className="surface space-y-3 p-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-14 w-full" />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <EmptyState
          icon={FolderTree}
          title="No categories yet"
          description="Create your first category so sellers can organize their listings."
          action={
            <Button onClick={openCreate}>
              <Plus aria-hidden="true" />
              Add category
            </Button>
          }
        />
      ) : (
        <TableWrapper>
          <Table>
            <THead>
              <TR>
                <TH>Category</TH>
                <TH>Description</TH>
                <TH>Listings</TH>
                <TH>Status</TH>
                <TH>Created</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {categories.map((category) => (
                <TR key={category.id}>
                  <TD className="min-w-[13rem]">
                    <div className="flex items-center gap-3">
                      <span className="size-10 shrink-0 overflow-hidden rounded-[calc(var(--radius)-6px)] border border-border bg-accent-soft">
                        {category.image ? (
                          <img src={resolveImage(category.image)} alt="" onError={onImageError()} className="size-full object-cover" />
                        ) : (
                          <span className="grid size-full place-items-center font-display text-base font-semibold text-primary">
                            {category.name.charAt(0).toUpperCase()}
                          </span>
                        )}
                      </span>
                      <span className="font-semibold text-foreground">{category.name}</span>
                    </div>
                  </TD>
                  <TD className="max-w-sm">
                    <p className="line-clamp-2 text-sm text-muted-foreground">{category.description}</p>
                  </TD>
                  <TD className="whitespace-nowrap">
                    <span className="font-semibold">{category.listingCount ?? 0}</span>
                  </TD>
                  <TD>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={Boolean(category.isActive)}
                        onCheckedChange={() => handleToggleActive(category)}
                        aria-label={`Toggle ${category.name} active status`}
                      />
                      <Badge variant={category.isActive ? "success" : "secondary"}>
                        {category.isActive ? "Active" : "Hidden"}
                      </Badge>
                    </div>
                  </TD>
                  <TD className="whitespace-nowrap text-xs text-muted-foreground">
                    {formatDate(category.createdAt)}
                  </TD>
                  <TD>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => openEdit(category)}
                        aria-label={`Edit ${category.name}`}
                        title="Edit category"
                      >
                        <Pencil aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setDeleteTarget(category)}
                        aria-label={`Delete ${category.name}`}
                        title="Delete category"
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </TableWrapper>
      )}

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!saving) setDialogOpen(open);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit “${editing.name}”` : "Create category"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Update the category details or hide it from the public marketplace."
                : "Add a category that sellers can pick when creating listings."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Field label="Category name" htmlFor="cat-name" error={errors.name} required>
              <Input
                id="cat-name"
                value={form.name}
                onChange={(event) => updateField("name", event.target.value)}
                placeholder="e.g. Cameras & Optics"
                maxLength={40}
                aria-invalid={Boolean(errors.name)}
              />
            </Field>

            <Field
              label="Description"
              htmlFor="cat-description"
              error={errors.description}
              hint={`${form.description.trim().length}/300 characters`}
              required
            >
              <Textarea
                id="cat-description"
                value={form.description}
                onChange={(event) => updateField("description", event.target.value)}
                placeholder="Briefly describe what kinds of items belong in this category."
                rows={3}
                maxLength={300}
                aria-invalid={Boolean(errors.description)}
              />
            </Field>

            <Field label="Category image URL (optional)" htmlFor="cat-image">
              <div className="flex gap-2">
                <Input
                  id="cat-image"
                  value={form.image}
                  onChange={(event) => updateField("image", event.target.value)}
                  placeholder="https://... or upload an image"
                  maxLength={500}
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={handleImageUpload}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="shrink-0"
                >
                  {uploading ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Upload aria-hidden="true" />}
                  Upload
                </Button>
              </div>
              {form.image ? (
                <img
                  src={resolveImage(form.image)}
                  alt="Category preview"
                  onError={onImageError()}
                  className="mt-2 h-24 w-36 rounded-[calc(var(--radius)-4px)] border border-border object-cover"
                />
              ) : null}
            </Field>

            <div className="flex items-center justify-between rounded-[calc(var(--radius)-2px)] border border-border bg-background/60 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-foreground">Visible publicly</p>
                <p className="text-xs text-muted-foreground">Show this category on public browse pages.</p>
              </div>
              <Switch
                checked={form.isActive}
                onCheckedChange={(checked) => updateField("isActive", checked)}
                aria-label="Category visible publicly"
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving || uploading}>
                {saving ? "Saving…" : editing ? "Save changes" : "Create category"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
        title={deleteTarget ? `Delete “${deleteTarget.name}”?` : "Delete category?"}
        description={
          deleteTarget
            ? `This permanently deletes “${deleteTarget.name}”. Categories that still have listings assigned cannot be deleted.`
            : ""
        }
        confirmLabel="Delete category"
        onConfirm={confirmDelete}
        loading={deleting}
      />
    </div>
  );
}
