"use client";

import { useState, useEffect, useCallback, useTransition } from "react";
import { getEvents } from "@/services/eventService";
import type { Event, PaginatedEvents } from "@/types/event";
import EventCard from "@/components/EventCard";
import SearchBar from "@/components/SearchBar";
import EventFilters from "@/components/EventFilters";
import Pagination from "@/components/Pagination";
import Loading from "@/components/Loading";
import {
  Calendar,
  AlertCircle,
  PlusCircle,
  SearchX,
  RefreshCw,
} from "@/components/icons";
import Link from "next/link";

export default function AllEventsPage() {
  // Query parameters state
  const [category, setCategory] = useState<string>("all");
  const [location, setLocation] = useState<string>("");
  const [isPublished, setIsPublished] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"eventDate" | "title">("eventDate");
  const [order, setOrder] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState<number>(1);
  const [limit] = useState<number>(6);

  // Frontend-side search state
  const [searchTitle, setSearchTitle] = useState<string>("");

  // Data fetching state
  const [paginatedData, setPaginatedData] = useState<PaginatedEvents | null>(
    null
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch events from API
  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await getEvents({
        category: category !== "all" ? category : undefined,
        location: location.trim() ? location.trim() : undefined,
        isPublished:
          isPublished === "true"
            ? true
            : isPublished === "false"
            ? false
            : undefined,
        sortBy,
        order,
        page,
        limit,
      });
      setPaginatedData(data);
    } catch (err: any) {
      setError(
        err?.message ||
          "Failed to load events from the API. Please ensure the backend is running."
      );
    } finally {
      setLoading(false);
    }
  }, [category, location, isPublished, sortBy, order, page, limit]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  // Handle filter changes (resets page to 1)
  const handleCategoryChange = (val: string) => {
    setCategory(val);
    setPage(1);
  };

  const handleLocationChange = (val: string) => {
    setLocation(val);
    setPage(1);
  };

  const handlePublishedChange = (val: string) => {
    setIsPublished(val);
    setPage(1);
  };

  const handleSortByChange = (val: "eventDate" | "title") => {
    setSortBy(val);
    setPage(1);
  };

  const handleOrderChange = (val: "asc" | "desc") => {
    setOrder(val);
    setPage(1);
  };

  const handleResetFilters = () => {
    setCategory("all");
    setLocation("");
    setIsPublished("all");
    setSortBy("eventDate");
    setOrder("asc");
    setSearchTitle("");
    setPage(1);
  };

  // Frontend-side title search (per specification: "The provided API does not define a search endpoint. Implement title search on the frontend using the events already fetched. Do not invent a backend route.")
  const rawItems = paginatedData?.items || [];
  const displayedEvents = rawItems.filter((evt) => {
    if (!searchTitle.trim()) return true;
    return evt.title.toLowerCase().includes(searchTitle.toLowerCase().trim());
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
      {/* Header and Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-1.5 text-blue-600 text-xs font-bold uppercase tracking-wider mb-1">
            <Calendar className="w-3.5 h-3.5" />
            <span>Campus Catalog</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            All Campus Events
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Browse, filter, and discover all student events and academic workshops.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/events/create-event"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-xs transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create New Event</span>
          </Link>
        </div>
      </div>

      {/* Search Bar */}
      <div className="mb-6 max-w-xl">
        <SearchBar
          value={searchTitle}
          onChange={setSearchTitle}
          placeholder="Search by event title (e.g. Cloud, Career, AI)..."
        />
        {searchTitle && (
          <p className="text-xs text-slate-500 mt-1.5">
            Searching for &ldquo;{searchTitle}&rdquo; in current results
          </p>
        )}
      </div>

      {/* Filters & Sorting Bar */}
      <EventFilters
        category={category}
        onCategoryChange={handleCategoryChange}
        location={location}
        onLocationChange={handleLocationChange}
        isPublished={isPublished}
        onPublishedChange={handlePublishedChange}
        sortBy={sortBy}
        onSortByChange={handleSortByChange}
        order={order}
        onOrderChange={handleOrderChange}
        onReset={handleResetFilters}
      />

      {/* Loading State */}
      {loading ? (
        <Loading message="Fetching events from Campus Events API..." />
      ) : error ? (
        /* Error State */
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center max-w-xl mx-auto my-8">
          <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-red-900">
            Error loading events
          </h3>
          <p className="text-sm text-red-700 mt-1.5">{error}</p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              onClick={() => fetchEvents()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
            <button
              onClick={handleResetFilters}
              className="px-4 py-2 rounded-lg bg-white border border-red-300 text-red-700 text-xs font-medium hover:bg-red-50 transition-colors"
            >
              Reset Filters
            </button>
          </div>
        </div>
      ) : rawItems.length === 0 ? (
        /* Empty State */
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center max-w-md mx-auto my-8 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <Calendar className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            No events found. Check back later!
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            No events matched your current category, location, or publication filters.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              onClick={handleResetFilters}
              className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
            >
              Reset All Filters
            </button>
            <Link
              href="/events/create-event"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Host Event</span>
            </Link>
          </div>
        </div>
      ) : displayedEvents.length === 0 ? (
        /* Title Search No-Match State */
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center max-w-md mx-auto my-8 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center mx-auto mb-3">
            <SearchX className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            No events matching &ldquo;{searchTitle}&rdquo;
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            Try checking for typos or clear your search query to see all events.
          </p>
          <div className="mt-5">
            <button
              onClick={() => setSearchTitle("")}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
            >
              Clear Title Search
            </button>
          </div>
        </div>
      ) : (
        /* Event Cards Grid */
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>

          {/* Pagination Controls */}
          {paginatedData && (
            <Pagination
              page={paginatedData.page}
              totalPages={paginatedData.totalPages}
              total={paginatedData.total}
              limit={paginatedData.limit}
              onPageChange={(newPage) => setPage(newPage)}
            />
          )}
        </>
      )}
    </div>
  );
}
