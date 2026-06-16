class Category < ApplicationRecord
  has_many :expenses

  validates :name, presence: true, uniqueness: { case_sensitive: false }

  before_destroy :ensure_not_referenced_by_expenses

  private

  def ensure_not_referenced_by_expenses
    return unless expenses.exists?

    errors.add(:base, "Cannot delete category with existing expenses")
    throw(:abort)
  end
end
