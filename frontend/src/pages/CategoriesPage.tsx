import React, { useEffect, useMemo, useState } from "react";
import { Button } from "../vibes";
import { COLORS } from "../constants/colors";
import {
  createCategory,
  deleteCategory,
  fetchCategories,
  updateCategory,
} from "../services/api";
import { Category } from "../types";
import ConfirmDialog from "../components/ConfirmDialog";
import { useToast } from "../components/ToastProvider";

const CategoriesPage: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState("");
  const [confirmCreateOpen, setConfirmCreateOpen] = useState(false);
  const [confirmUpdateOpen, setConfirmUpdateOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Category | null>(null);

  const { showToast } = useToast();

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => a.name.localeCompare(b.name)),
    [categories],
  );

  const loadCategories = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await fetchCategories();
      setCategories(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load categories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleCreate = async () => {
    const name = newName.trim();
    if (!name) return;

    try {
      setSaving(true);
      setError("");
      const created = await createCategory(name);
      setCategories((prev) => [...prev, created]);
      setNewName("");
      showToast("Category created successfully.", "success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create category");
      showToast("Failed to create category.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleStartEdit = (category: Category) => {
    setEditingId(category.id);
    setEditingName(category.name);
  };

  const handleSaveEdit = async () => {
    if (editingId === null) return;
    const name = editingName.trim();
    if (!name) return;

    try {
      setError("");
      const updated = await updateCategory(editingId, name);
      setCategories((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setEditingId(null);
      setEditingName("");
      showToast("Category updated successfully.", "success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update category");
      showToast("Failed to update category.", "error");
    }
  };

  const handleDelete = async (category: Category) => {
    try {
      setError("");
      await deleteCategory(category.id);
      setCategories((prev) => prev.filter((c) => c.id !== category.id));
      showToast("Category deleted successfully.", "success");
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : "";
      const loweredMessage = rawMessage.toLowerCase();
      const isInUseBlocker =
        loweredMessage.includes("in use") ||
        loweredMessage.includes("in-use") ||
        loweredMessage.includes("expense") ||
        loweredMessage.includes("cannot delete category");

      const deleteMessage = isInUseBlocker
        ? "Cannot delete category because it is currently used by existing expenses."
        : rawMessage || "Failed to delete category.";

      setError(deleteMessage);
      showToast(deleteMessage, "error");
    }
  };

  const pageStyle: React.CSSProperties = {
    padding: "48px 64px",
    minHeight: "100vh",
    background: COLORS.secondary.s01,
  };

  return (
    <div style={pageStyle}>
      <h1 style={{ margin: 0, marginBottom: "20px", color: COLORS.secondary.s10 }}>Categories</h1>

      <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New category name"
          style={{ padding: "10px", border: "1px solid #d0d5dd", borderRadius: "8px", minWidth: "280px" }}
        />
        <Button
          variant="primary"
          onClick={() => setConfirmCreateOpen(true)}
          disabled={saving || !newName.trim()}
        >
          {saving ? "Adding..." : "Add Category"}
        </Button>
      </div>

      {error && <div style={{ color: "#d92d20", marginBottom: "12px" }}>{error}</div>}

      {loading ? (
        <div>Loading categories...</div>
      ) : (
        <div style={{ background: "white", border: "1px solid #eaecf0", borderRadius: "12px" }}>
          {sortedCategories.map((category) => (
            <div
              key={category.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "12px 16px",
                borderBottom: "1px solid #f2f4f7",
                gap: "10px",
              }}
            >
              {editingId === category.id ? (
                <input
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  style={{ padding: "8px", border: "1px solid #d0d5dd", borderRadius: "6px", minWidth: "280px" }}
                />
              ) : (
                <span>{category.name}</span>
              )}

              <div style={{ display: "flex", gap: "8px" }}>
                {editingId === category.id ? (
                  <>
                    <Button variant="primary" onClick={() => setConfirmUpdateOpen(true)}>Save</Button>
                    <Button variant="secondary" onClick={() => setEditingId(null)}>Cancel</Button>
                  </>
                ) : (
                  <>
                    <Button variant="secondary" onClick={() => handleStartEdit(category)}>Edit</Button>
                    <Button variant="secondary" onClick={() => setPendingDelete(category)}>Delete</Button>
                  </>
                )}
              </div>
            </div>
          ))}

          {sortedCategories.length === 0 && (
            <div style={{ padding: "16px", color: "#667085" }}>No categories yet.</div>
          )}
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmCreateOpen}
        title="Create Category"
        message={`Create category "${newName.trim()}"?`}
        confirmLabel="Create"
        onConfirm={async () => {
          setConfirmCreateOpen(false);
          await handleCreate();
        }}
        onCancel={() => setConfirmCreateOpen(false)}
        isLoading={saving}
      />

      <ConfirmDialog
        isOpen={confirmUpdateOpen}
        title="Update Category"
        message="Save changes to this category?"
        confirmLabel="Update"
        onConfirm={async () => {
          setConfirmUpdateOpen(false);
          await handleSaveEdit();
        }}
        onCancel={() => setConfirmUpdateOpen(false)}
      />

      <ConfirmDialog
        isOpen={!!pendingDelete}
        title="Delete Category"
        message={pendingDelete ? `Are you sure you want to delete "${pendingDelete.name}"?` : ""}
        confirmLabel="Delete"
        variant="danger"
        onConfirm={async () => {
          if (!pendingDelete) return;
          const category = pendingDelete;
          setPendingDelete(null);
          await handleDelete(category);
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
};

export default CategoriesPage;
