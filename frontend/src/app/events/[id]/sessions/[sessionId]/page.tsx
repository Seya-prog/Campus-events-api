"use client";

import { useEffect, useState, use } from "react";
import { getSessionById, getEventById } from "@/services/eventService";
import type { Session, Event } from "@/types/event";
import { formatDate } from "@/components/EventCard";
import Loading from "@/components/Loading";
import Link from "next/link";
import {
  Clock,
  MapPin,
  Calendar,
  ArrowLeft,
  AlertCircle,
  HelpCircle,
  Layers,
  ChevronRight,
} from "@/components/icons";

interface SessionDetailsPageProps {
  params: Promise<{ id: string; sessionId: string }>;
}

export default function SessionDetailsPage({
  params,
}: SessionDetailsPageProps) {
  const resolvedParams = use(params);
  const { id: eventId, sessionId } = resolvedParams;

  const [session, setSession] = useState<Session | null>(null);
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isNotFound, setIsNotFound] = useState<boolean>(false);

  useEffect(() => {
    async function loadSession() {
      setLoading(true);
      setError(null);
      setIsNotFound(false);

      try {
        const [sessionData, eventData] = await Promise.all([
          getSessionById(eventId, sessionId),
          getEventById(eventId).catch(() => null),
        ]);
        setSession(sessionData);
        setEvent(eventData);
      } catch (err: any) {
        const msg = err?.message || "";
        if (msg.includes("not found") || msg.includes("404")) {
          setIsNotFound(true);
        } else {
          setError(msg || "Failed to load session details");
        }
      } finally {
        setLoading(false);
      }
    }

    if (eventId && sessionId) {
      loadSession();
    }
  }, [eventId, sessionId]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <Loading message="Loading session agenda & room details..." />
      </div>
    );
  }

  if (isNotFound || (!session && !error)) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4 border border-amber-200">
          <HelpCircle className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900">
          Session Not Found
        </h2>
        <p className="text-sm text-slate-500 mt-2">
          Session &ldquo;{sessionId}&rdquo; was not found under event &ldquo;{eventId}&rdquo;.
        </p>
        <div className="mt-6">
          <Link
            href={`/events/${eventId}`}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Event Details</span>
          </Link>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4 border border-red-200">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900">
          Failed to Load Session
        </h2>
        <p className="text-sm text-red-600 mt-2">{error}</p>
        <div className="mt-6">
          <Link
            href={`/events/${eventId}`}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 text-white text-sm font-semibold hover:bg-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Event</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 w-full">
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs font-medium text-slate-600 mb-6">
        <Link href="/events" className="hover:text-slate-900 transition-colors">
          Events
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <Link
          href={`/events/${eventId}`}
          className="hover:text-slate-900 transition-colors truncate max-w-xs"
        >
          {event?.title || eventId}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-slate-900 font-semibold">Session {sessionId}</span>
      </nav>

      {/* Main Session Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-6 sm:p-8 bg-linear-to-b from-blue-50/60 to-white border-b border-slate-100">
          <div className="flex items-center gap-2 mb-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
              <Layers className="w-3.5 h-3.5" />
              Campus Session
            </span>
            <span className="text-xs font-mono text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
              ID: {session!.id}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
            {session!.title}
          </h1>
        </div>

        {/* Schedule & Location */}
        <div className="p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div className="flex items-center gap-2 text-blue-600 text-xs font-bold uppercase tracking-wider mb-1">
                <Clock className="w-4 h-4" />
                <span>Start Time</span>
              </div>
              <div className="text-base font-semibold text-slate-900">
                {formatDate(session!.startsAt)}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div className="flex items-center gap-2 text-indigo-600 text-xs font-bold uppercase tracking-wider mb-1">
                <Clock className="w-4 h-4" />
                <span>End Time</span>
              </div>
              <div className="text-base font-semibold text-slate-900">
                {formatDate(session!.endsAt)}
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 flex items-start gap-3">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700 shrink-0 mt-0.5">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <span className="block text-xs font-bold text-emerald-800 uppercase tracking-wider">
                Assigned Room / Venue
              </span>
              <span className="text-base font-bold text-slate-900 mt-0.5 block">
                {session!.room}
              </span>
            </div>
          </div>

          {/* Related Event Information */}
          {event && (
            <div className="pt-6 border-t border-slate-100">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-3">
                Related Event Information
              </h2>
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    {event.title}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                    <span className="capitalize font-medium text-slate-700">
                      Category: {event.category}
                    </span>
                    <span>•</span>
                    <span>Location: {event.location}</span>
                  </div>
                </div>

                <Link
                  href={`/events/${event.id}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors shrink-0"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>View Full Event</span>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Action bar */}
        <div className="p-6 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <Link
            href={`/events/${eventId}`}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Event</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
