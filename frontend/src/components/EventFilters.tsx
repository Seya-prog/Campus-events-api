"use client";

import { Filter, RotateCcw, MapPin, Tag } from "@/components/icons";

interface EventFiltersProps {
  category: string;
  onCategoryChange: (category: string) => void;
  location: string;
  onLocationChange: (location: string) => void;
  isPublished: string;
  onPublishedChange: (status: string) => void;
  sortBy: "eventDate" | "title";
  onSortByChange: (sort: "eventDate" | "title") => void;
  order: "asc" | "desc";
  onOrderChange: (order: "asc" | "desc") => void;
  onReset: () => void;
}

export default function EventFilters({
  category,
  onCategoryChange,
  location,
  onLocationChange,
  isPublished,
  onPublishedChange,
  sortBy,
  onSortByChange,
  order,
  onOrderChange,
  onReset,
}: EventFiltersProps) {
  const categories = [
    { value: "all", label: "All Categories" },
    { value: "technology", label: "Technology" },
    { value: "career", label: "Career" },
    { value: "arts", label: "Arts & Culture" },
    { value: "sports", label: "Sports" },
  ];

  const publicationStatuses = [
    { value: "all", label: "All Statuses" },
    { value: "true", label: "Published Only" },
    { value: "false", label: "Drafts Only" },
  ];

  const hasActiveFilters =
    (category && category !== "all") ||
    location.trim() !== "" ||
    (isPublished && isPublished !== "all") ||
    sortBy !== "eventDate" ||
    order !== "asc";

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs mb-8 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2 text-slate-800 font-semibold text-sm">
          <Filter className="w-4 h-4 text-blue-600" />
          <span>Filters & Sorting</span>
        </div>
        {hasActiveFilters && (
          <button
            onClick={onReset}
            className="flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-red-600 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Filters</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* Category Filter */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            Category
          </label>
          <div className="relative">
            <select
              value={category}
              onChange={(e) => onCategoryChange(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all appearance-none cursor-pointer"
            >
              {categories.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-0 flex items-center pr-2.5 pointer-events-none text-slate-400">
              <Tag className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>

        {/* Location Filter */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            Location
          </label>
          <div className="relative">
            <input
              type="text"
              placeholder="e.g. Hall B, Union..."
              value={location}
              onChange={(e) => onLocationChange(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
            />
            <div className="absolute inset-y-0 right-0 flex items-center pr-2.5 pointer-events-none text-slate-400">
              <MapPin className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>

        {/* Publication Status */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            Publication Status
          </label>
          <select
            value={isPublished}
            onChange={(e) => onPublishedChange(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all appearance-none cursor-pointer"
          >
            {publicationStatuses.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        </div>

        {/* Sort Field */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            Sort By
          </label>
          <select
            value={sortBy}
            onChange={(e) =>
              onSortByChange(e.target.value as "eventDate" | "title")
            }
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all appearance-none cursor-pointer"
          >
            <option value="eventDate">Event Date</option>
            <option value="title">Event Title</option>
          </select>
        </div>

        {/* Order Toggle */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            Order
          </label>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => onOrderChange("asc")}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                order === "asc"
                  ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                  : "bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100"
              }`}
            >
              Ascending
            </button>
            <button
              type="button"
              onClick={() => onOrderChange("desc")}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                order === "desc"
                  ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                  : "bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100"
              }`}
            >
              Descending
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
