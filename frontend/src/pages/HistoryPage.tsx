import React, { useState, useEffect, useMemo } from "react";
import { getExpenses, createExpense, fetchCategories, createCategory } from "../services/api";
import { Expense, ExpenseFormData } from "../types";
import YearNavigation from "../components/YearNavigation";
import { MonthNavigation } from "../components/MonthNavigation";
import CategoryBreakdown from "../components/CategoryBreakdown";
import { CalendarExpenseTable } from "../components/CalendarExpenseTable";
import { ExpenseForm } from "../components/ExpenseForm";
import { Modal, Button } from "../vibes";
import { COLORS } from "../constants/colors";
import { useToast } from "../components/ToastProvider";

type SortOrder = "desc" | "asc";

const HistoryPage: React.FC = () => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [categoryError, setCategoryError] = useState("");
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);

  // NEW: History-only filters
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc"); // default: newest first
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const { showToast } = useToast();

  // Get year and month from URL params, default to current date if not provided
  const getInitialYearMonth = () => {
    const params = new URLSearchParams(window.location.search);
    const currentDate = new Date();
    const yearParam = params.get("year");
    const monthParam = params.get("month");

    return {
      year: yearParam ? parseInt(yearParam) : currentDate.getFullYear(),
      month: monthParam ? parseInt(monthParam) : currentDate.getMonth() + 1,
    };
  };

  const initial = getInitialYearMonth();
  const [selectedYear, setSelectedYear] = useState(initial.year);
  const [selectedMonth, setSelectedMonth] = useState(initial.month);

  // Update URL when year or month changes
  const updateURL = (year: number, month: number) => {
    const params = new URLSearchParams();
    params.set("year", year.toString());
    params.set("month", month.toString());
    const newURL = `${window.location.pathname}?${params.toString()}`;
    window.history.pushState({}, "", newURL);
  };

  // Initialize URL params if not present
  useEffect(() => {
    updateURL(selectedYear, selectedMonth);
  }, []);

  useEffect(() => {
    fetchExpenses();
  }, [selectedYear, selectedMonth]);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const data = await fetchCategories();
      setCategories(data.map((c) => c.name));
    } catch (error) {
      console.error("Error fetching categories:", error);
      showToast("Failed to load categories.", "error");
    }
  };

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      const data = await getExpenses(selectedYear, selectedMonth);
      setExpenses(data);
    } catch (error) {
      console.error("Error fetching expenses:", error);
      showToast("Failed to load expenses.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleYearChange = (year: number) => {
    setSelectedYear(year);
    updateURL(year, selectedMonth);
  };

  const handleMonthChange = (month: number) => {
    setSelectedMonth(month);
    updateURL(selectedYear, month);
  };

  const handleAddExpense = async (data: ExpenseFormData) => {
    try {
      await createExpense(data);
      setIsModalOpen(false);
      await fetchExpenses();
      showToast("Expense added successfully.", "success");
    } catch (error) {
      console.error("Error creating expense:", error);
      showToast("Failed to add expense.", "error");
      throw error;
    }
  };

  const handleCreateCategory = async () => {
    const name = newCategoryName.trim();
    if (!name) {
      setCategoryError("Category name is required");
      return;
    }

    setIsCreatingCategory(true);
    setCategoryError("");

    try {
      const created = await createCategory(name);
      setCategories((prev) => {
        const next = [...prev, created.name];
        return Array.from(new Set(next)).sort((a, b) => a.localeCompare(b));
      });
      setIsCategoryModalOpen(false);
      setNewCategoryName("");
      showToast("Category created successfully.", "success");
    } catch (error) {
      console.error("Error creating category:", error);
      setCategoryError("Unable to create category. It may already exist.");
      showToast("Failed to create category.", "error");
    } finally {
      setIsCreatingCategory(false);
    }
  };

  const handleExpenseUpdated = async () => {
    await fetchExpenses();
    showToast("Expense updated successfully.", "success");
  };

  const handleExpenseDeleted = async () => {
    await fetchExpenses();
    showToast("Expense deleted successfully.", "success");
  };

  // NEW: apply category filter + date sort (History page only)
  const filteredExpenses = useMemo(() => {
    const byCategory =
      selectedCategory === "all"
        ? expenses
        : expenses.filter((expense) => (expense.category || "Uncategorized") === selectedCategory);

    const sorted = [...byCategory].sort((a, b) => {
      const aTime = new Date(a.date).getTime();
      const bTime = new Date(b.date).getTime();
      return sortOrder === "asc" ? aTime - bTime : bTime - aTime;
    });

    return sorted;
  }, [expenses, selectedCategory, sortOrder]);

  // Calculate category breakdown (based on filtered results so cards and table stay consistent)
  const categoryData = filteredExpenses.reduce(
    (acc, expense) => {
      const category = expense.category || "Uncategorized";
      if (!acc[category]) {
        acc[category] = { category, amount: 0, count: 0 };
      }
      acc[category].amount += Number(expense.amount);
      acc[category].count += 1;
      return acc;
    },
    {} as Record<string, { category: string; amount: number; count: number }>,
  );

  const categorySummary = Object.values(categoryData).sort(
    (a, b) => b.amount - a.amount,
  );
  const total = categorySummary.reduce((sum, cat) => sum + cat.amount, 0);
  const totalCount = categorySummary.reduce((sum, cat) => sum + cat.count, 0);

  const pageStyle: React.CSSProperties = {
    padding: "48px 64px",
    minHeight: "100vh",
    background: COLORS.secondary.s01,
  };

  const headerStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: "24px",
    justifyContent: "space-between",
  };

  const leftHeaderStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: "24px",
  };

  const titleStyle: React.CSSProperties = {
    fontSize: "40px",
    fontWeight: 700,
    color: COLORS.secondary.s10,
    margin: 0,
    flexShrink: 0,
  };

  const loadingStyle: React.CSSProperties = {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "48px",
    fontSize: "18px",
    color: COLORS.secondary.s08,
  };

  return (
    <div style={pageStyle}>
      <div style={headerStyle}>
        <div style={leftHeaderStyle}>
          <h1 style={titleStyle}>Expense History</h1>
          <YearNavigation
            currentYear={selectedYear}
            onYearChange={handleYearChange}
          />
        </div>
        <div style={{ display: "flex", gap: "12px" }}>
          <Button variant="secondary" onClick={() => setIsCategoryModalOpen(true)}>
            Add Category
          </Button>
          <Button variant="primary" onClick={() => setIsModalOpen(true)}>
            Add Expense
          </Button>
        </div>
      </div>

      <MonthNavigation
        currentMonth={selectedMonth}
        currentYear={selectedYear}
        onMonthChange={handleMonthChange}
      />

      {/* NEW: Controls */}
      <div
        style={{
          display: "flex",
          gap: "12px",
          alignItems: "center",
          flexWrap: "wrap",
          marginTop: "16px",
        }}
      >
        <Button
          variant="secondary"
          onClick={() => setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))}
        >
          {sortOrder === "asc" ? "Sort: Oldest to Newest" : "Sort: Newest to Oldest"}
        </Button>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          style={{
            padding: "10px 12px",
            borderRadius: "8px",
            border: "1px solid #d0d5dd",
            background: "#fff",
            minWidth: "220px",
          }}
        >
          <option value="all">All Categories</option>
          {Array.from(
            new Set([
              ...categories,
              ...expenses.map((e) => e.category || "Uncategorized"),
            ]),
          )
            .sort((a, b) => a.localeCompare(b))
            .map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
        </select>
      </div>

      <div>
        {loading ? (
          <div style={loadingStyle}>Loading...</div>
        ) : (
          <>
            <CategoryBreakdown
              categories={categorySummary}
              total={total}
              totalCount={totalCount}
            />
            <div style={{ marginTop: "32px" }}>
              <CalendarExpenseTable
                expenses={filteredExpenses}
                onExpenseUpdated={handleExpenseUpdated}
                onExpenseDeleted={handleExpenseDeleted}
                onExpenseUpdateError={() => showToast("Failed to update expense.", "error")}
                onExpenseDeleteError={() => showToast("Failed to delete expense.", "error")}
              />
            </div>
          </>
        )}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add New Expense"
      >
        <ExpenseForm
          onSubmit={handleAddExpense}
          onCancel={() => setIsModalOpen(false)}
          categories={categories}
        />
      </Modal>

      <Modal
        isOpen={isCategoryModalOpen}
        onClose={() => {
          setIsCategoryModalOpen(false);
          setCategoryError("");
        }}
        title="Add New Category"
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <input
            type="text"
            placeholder="Enter category name"
            value={newCategoryName}
            onChange={(e) => {
              setNewCategoryName(e.target.value);
              if (categoryError) setCategoryError("");
            }}
            style={{ padding: "10px 12px", borderRadius: "8px", border: "1px solid #d0d5dd" }}
          />
          {categoryError && (
            <div style={{ color: "#d92d20", fontSize: "14px" }}>{categoryError}</div>
          )}
          <div style={{ display: "flex", gap: "8px" }}>
            <Button
              variant="primary"
              onClick={handleCreateCategory}
              disabled={isCreatingCategory}
              fullWidth
            >
              {isCreatingCategory ? "Saving..." : "Save Category"}
            </Button>
            <Button
              variant="secondary"
              onClick={() => setIsCategoryModalOpen(false)}
              disabled={isCreatingCategory}
            >
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default HistoryPage;