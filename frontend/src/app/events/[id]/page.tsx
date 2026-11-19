"use client";

import { useEffect, useState, use } from "react";
import { getEventById, getEventSessions } from "@/services/eventService";
import type { Event, Session } from "@/types/event";
import { formatDate, getCategoryBadgeClass } from "@/components/EventCard";
import SessionModal from "@/components/SessionModal";
import Loading from "@/components/Loading";
import Link from "next/link";
import {
  Calendar,
  MapPin,
  Tag,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Layers,
  AlertCircle,
  HelpCircle,
  ExternalLink,
} from "@/components/icons";

interface EventDetailsPageProps {
  params: Promise<{ id: string }>;
}

export default function EventDetailsPage({ params }: EventDetailsPageProps) {
  const resolvedParams = use(params);
  const eventId = resolvedParams.id;

  const [event, setEvent] = useState<Event | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isNotFound, setIsNotFound] = useState<boolean>(false);

  // Modal state for selected session
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setError(null);
      setIsNotFound(false);

      try {
        const [eventData, sessionsData] = await Promise.all([
          getEventById(eventId),
          getEventSessions(eventId).catch(() => [] as Session[]),
        ]);
        setEvent(eventData);
        setSessions(sessionsData);
      } catch (err: any) {
        const msg = err?.message || "";
        if (msg.includes("not found") || msg.includes("404")) {
          setIsNotFound(true);
        } else {
          setError(msg || "Failed to load event details");
        }
      } finally {
        setLoading(false);
      }
    }

    if (eventId) {
      loadData();
    }
  }, [eventId]);

  // Loading state
  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <Loading message="Loading event details and sessions..." />
      </div>
    );
  }

  // Not Found state
  if (isNotFound || (!event && !error)) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4 border border-amber-200">
          <HelpCircle className="w-8 h-8" />
        </div>
        <span className="text-xs font-bold uppercase tracking-wider text-amber-700 bg-amber-100 px-3 py-1 rounded-full">
          Event Not Found
        </span>
        <h2 className="text-2xl font-extrabold text-slate-900 mt-3">
          Event ID &ldquo;{eventId}&rdquo; Does Not Exist
        </h2>
        <p className="text-sm text-slate-500 mt-2 leading-relaxed">
          The event you are looking for may have been removed or the link might be
          incorrect. Please verify the ID or browse existing events.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link
            href="/events"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors shadow-xs"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Events</span>
          </Link>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4 border border-red-200">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900">
          Failed to Load Event
        </h2>
        <p className="text-sm text-red-600 mt-2">{error}</p>
        <div className="mt-6">
          <Link
            href="/events"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 text-white text-sm font-semibold hover:bg-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Events Catalog</span>
          </Link>
        </div>
      </div>
    );
  }

  const categoryClass = getCategoryBadgeClass(event!.category);
  const formattedDate = formatDate(event!.eventDate);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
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

      {/* Main Event Header Card */}
      <article className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Banner with tags */}
        <div className="p-6 sm:p-8 border-b border-slate-100 bg-linear-to-b from-slate-50/80 to-white">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold capitalize border ${categoryClass}`}
            >
              <Tag className="w-3.5 h-3.5" />
              {event!.category}
            </span>

            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">
                ID: {event!.id}
              </span>
              {event!.isPublished ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Published
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  Draft
                </span>
              )}
            </div>
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
            {event!.title}
          </h1>

          {/* Key metadata grid */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-slate-50 p-4 rounded-2xl border border-slate-200/60">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-blue-100 text-blue-700 shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <span className="block text-xs font-semibold text-slate-500 uppercase">
                  Date & Time
                </span>
                <span className="font-semibold text-slate-900">
                  {formattedDate}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <span className="block text-xs font-semibold text-slate-500 uppercase">
                  Location
                </span>
                <span className="font-semibold text-slate-900">
                  {event!.location}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Full Description */}
        <div className="p-6 sm:p-8 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            About This Event
          </h2>
          <p className="text-slate-700 leading-relaxed text-base whitespace-pre-line">
            {event!.description}
          </p>
        </div>
      </article>

      {/* Sessions Section */}
      <section className="mt-12">
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-blue-600 text-xs font-bold uppercase tracking-wider">
              <Layers className="w-3.5 h-3.5" />
              <span>Event Schedule</span>
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900 mt-1">
              Sessions ({sessions.length})
            </h2>
            <p className="text-sm text-slate-500">
              Browse session agendas, rooms, and start times. Click any session for details.
            </p>
          </div>
        </div>

        {sessions.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-xs">
            <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-2">
              <Layers className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-slate-700">
              No sessions scheduled for this event yet.
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              Sessions will appear here once published by event organizers.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sessions.map((session) => (
              <div
                key={session.id}
                onClick={() => setSelectedSession(session)}
                className="group p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:shadow-md hover:border-blue-400 cursor-pointer transition-all duration-150 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-mono text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                      {session.id}
                    </span>
                    <span className="text-xs font-semibold text-blue-600 group-hover:underline flex items-center gap-1">
                      <span>View Session</span>
                      <ExternalLink className="w-3 h-3" />
                    </span>
                  </div>

                  <h3 className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors text-base">
                    {session.title}
                  </h3>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    <span>
                      {formatDate(session.startsAt)} &ndash;{" "}
                      {formatDate(session.endsAt)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="font-medium text-slate-700">
                      Room: {session.room}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Session Modal */}
      {selectedSession && (
        <SessionModal
          session={selectedSession}
          event={event}
          onClose={() => setSelectedSession(null)}
        />
      )}
    </div>
  );
}
