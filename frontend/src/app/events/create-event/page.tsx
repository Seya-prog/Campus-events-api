"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createEvent } from "@/services/eventService";
import type { Event } from "@/types/event";
import {
  PlusCircle,
  Calendar,
  MapPin,
  Tag,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Loader2,
} from "@/components/icons";
import Link from "next/link";

interface FormErrors {
  title?: string;
  description?: string;
  location?: string;
  eventDate?: string;
  category?: string;
}

export default function CreateEventPage() {
  const router = useRouter();

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    location: "",
    eventDate: "",
    category: "technology",
    isPublished: true,
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [createdEvent, setCreatedEvent] = useState<Event | null>(null);

  const categories = [
    { value: "technology", label: "Technology & Engineering" },
    { value: "career", label: "Career & Networking" },
    { value: "arts", label: "Arts & Culture" },
    { value: "sports", label: "Sports & Athletics" },
    { value: "academics", label: "Academics & Research" },
  ];

  // Validation function
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = "Event title is required.";
    } else if (formData.title.trim().length < 3) {
      newErrors.title = "Title must be at least 3 characters long.";
    }

    if (!formData.description.trim()) {
      newErrors.description = "Event description is required.";
    } else if (formData.description.trim().length < 5) {
      newErrors.description = "Description must be at least 5 characters long.";
    }

    if (!formData.location.trim()) {
      newErrors.location = "Campus location or room is required.";
    }

    if (!formData.eventDate) {
      newErrors.eventDate = "Event date and time is required.";
    } else {
      const parsedDate = new Date(formData.eventDate);
      if (isNaN(parsedDate.getTime())) {
        newErrors.eventDate = "Please provide a valid date and time.";
      }
    }

    if (!formData.category.trim()) {
      newErrors.category = "Please select an event category.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);

    try {
      // Ensure ISO 8601 string formatting required by NestJS IsISO8601 validator
      const isoDate = new Date(formData.eventDate).toISOString();

      const newEvent = await createEvent({
        title: formData.title.trim(),
        description: formData.description.trim(),
        location: formData.location.trim(),
        eventDate: isoDate,
        category: formData.category,
        isPublished: formData.isPublished,
      });

      setCreatedEvent(newEvent);

      // Reset form
      setFormData({
        title: "",
        description: "",
        location: "",
        eventDate: "",
        category: "technology",
        isPublished: true,
      });
      setErrors({});
    } catch (err: any) {
      setServerError(
        err?.message ||
          "Failed to create event. Please verify backend connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
      {/* Back button */}
      <div className="mb-6">
        <Link
          href="/events"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Events</span>
        </Link>
      </div>

      {/* Header */}
      <div className="mb-8">
        <div className="inline-flex items-center gap-1.5 text-blue-600 text-xs font-bold uppercase tracking-wider mb-1">
          <PlusCircle className="w-3.5 h-3.5" />
          <span>Event Organizer</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Create New Campus Event
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Publish a workshop, lecture, or activity to the campus events portal.
        </p>
      </div>

      {/* Success Notification State */}
      {createdEvent && (
        <div className="mb-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 shadow-xs animate-in fade-in duration-200">
          <div className="flex items-start gap-4">
            <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-700 shrink-0 mt-0.5">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-bold text-emerald-950">
                Event Created Successfully!
              </h2>
              <p className="text-sm text-emerald-800 mt-1">
                &ldquo;{createdEvent.title}&rdquo; was published with ID{" "}
                <code className="font-mono bg-emerald-100 px-1.5 py-0.5 rounded text-xs">
                  {createdEvent.id}
                </code>
                .
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Link
                  href={`/events/${createdEvent.id}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-xs transition-colors"
                >
                  <span>View Created Event</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/events"
                  className="px-4 py-2 rounded-xl bg-white border border-emerald-300 text-emerald-800 text-xs font-semibold hover:bg-emerald-50 transition-colors"
                >
                  Browse Event List
                </Link>
                <button
                  type="button"
                  onClick={() => setCreatedEvent(null)}
                  className="text-xs text-emerald-700 hover:underline ml-auto"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Server Error Alert */}
      {serverError && (
        <div className="mb-8 rounded-2xl border border-red-200 bg-red-50 p-5 shadow-xs flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-bold text-red-900">
              Error submitting event
            </h2>
            <p className="text-xs text-red-700 mt-0.5 leading-relaxed">
              {serverError}
            </p>
          </div>
        </div>
      )}

      {/* Main Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-6"
        noValidate
      >
        {/* Title Field */}
        <div>
          <label
            htmlFor="title"
            className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
          >
            Event Title <span className="text-red-500">*</span>
          </label>
          <input
            id="title"
            type="text"
            placeholder="e.g. Intro to Cloud Computing"
            value={formData.title}
            onChange={(e) => {
              setFormData({ ...formData, title: e.target.value });
              if (errors.title) setErrors({ ...errors, title: undefined });
            }}
            className={`w-full px-4 py-2.5 rounded-xl border text-sm text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-2 transition-all ${
              errors.title
                ? "border-red-400 bg-red-50/30 focus:ring-red-400"
                : "border-slate-300 bg-slate-50 focus:bg-white focus:ring-blue-500 focus:border-blue-500"
            }`}
          />
          {errors.title && (
            <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1 font-medium">
              <AlertCircle className="w-3.5 h-3.5" />
              {errors.title}
            </p>
          )}
        </div>

        {/* Description Field */}
        <div>
          <label
            htmlFor="description"
            className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
          >
            Description <span className="text-red-500">*</span>
          </label>
          <textarea
            id="description"
            rows={4}
            placeholder="Describe what students will learn, agenda highlights, prerequisites, etc."
            value={formData.description}
            onChange={(e) => {
              setFormData({ ...formData, description: e.target.value });
              if (errors.description)
                setErrors({ ...errors, description: undefined });
            }}
            className={`w-full px-4 py-2.5 rounded-xl border text-sm text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-2 transition-all resize-y ${
              errors.description
                ? "border-red-400 bg-red-50/30 focus:ring-red-400"
                : "border-slate-300 bg-slate-50 focus:bg-white focus:ring-blue-500 focus:border-blue-500"
            }`}
          />
          {errors.description && (
            <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1 font-medium">
              <AlertCircle className="w-3.5 h-3.5" />
              {errors.description}
            </p>
          )}
        </div>

        {/* Location & Event Date Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Location Field */}
          <div>
            <label
              htmlFor="location"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
            >
              Location / Venue <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                id="location"
                type="text"
                placeholder="e.g. Engineering Block, Room 2"
                value={formData.location}
                onChange={(e) => {
                  setFormData({ ...formData, location: e.target.value });
                  if (errors.location)
                    setErrors({ ...errors, location: undefined });
                }}
                className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-2 transition-all ${
                  errors.location
                    ? "border-red-400 bg-red-50/30 focus:ring-red-400"
                    : "border-slate-300 bg-slate-50 focus:bg-white focus:ring-blue-500 focus:border-blue-500"
                }`}
              />
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <MapPin className="w-4 h-4" />
              </div>
            </div>
            {errors.location && (
              <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5" />
                {errors.location}
              </p>
            )}
          </div>

          {/* Event Date Field */}
          <div>
            <label
              htmlFor="eventDate"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
            >
              Event Date & Time <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                id="eventDate"
                type="datetime-local"
                value={formData.eventDate}
                onChange={(e) => {
                  setFormData({ ...formData, eventDate: e.target.value });
                  if (errors.eventDate)
                    setErrors({ ...errors, eventDate: undefined });
                }}
                className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm text-slate-900 focus:outline-hidden focus:ring-2 transition-all ${
                  errors.eventDate
                    ? "border-red-400 bg-red-50/30 focus:ring-red-400"
                    : "border-slate-300 bg-slate-50 focus:bg-white focus:ring-blue-500 focus:border-blue-500"
                }`}
              />
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Calendar className="w-4 h-4" />
              </div>
            </div>
            {errors.eventDate && (
              <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5" />
                {errors.eventDate}
              </p>
            )}
          </div>
        </div>

        {/* Category Field */}
        <div>
          <label
            htmlFor="category"
            className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
          >
            Category <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <select
              id="category"
              value={formData.category}
              onChange={(e) => {
                setFormData({ ...formData, category: e.target.value });
                if (errors.category)
                  setErrors({ ...errors, category: undefined });
              }}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all appearance-none cursor-pointer"
            >
              {categories.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Tag className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Published Toggle Switch */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
          <div>
            <span className="block text-sm font-bold text-slate-900">
              Publish Immediately
            </span>
            <span className="block text-xs text-slate-500 mt-0.5">
              Published events appear on the dashboard and in all student searches.
            </span>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={formData.isPublished}
              onChange={(e) =>
                setFormData({ ...formData, isPublished: e.target.checked })
              }
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
        </div>

        {/* Submit Actions */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-end gap-3">
          <Link
            href="/events"
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold text-center transition-colors"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-semibold shadow-xs transition-colors"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Publishing Event...</span>
              </>
            ) : (
              <>
                <PlusCircle className="w-4 h-4" />
                <span>Create Event</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
