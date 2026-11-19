"use client";

import type { Session, Event } from "@/types/event";
import { formatDate } from "@/components/EventCard";
import { X, Clock, MapPin, Calendar, ExternalLink } from "@/components/icons";
import Link from "next/link";

interface SessionModalProps {
  session: Session | null;
  event: Event | null;
  onClose: () => void;
}

export default function SessionModal({
  session,
  event,
  onClose,
}: SessionModalProps) {
  if (!session) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 mb-2">
              Session Details
            </span>
            <h3 className="text-xl font-bold text-slate-900 leading-snug">
              {session.title}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Details Grid */}
        <div className="py-5 space-y-4">
          <div className="flex items-start gap-3 text-sm">
            <div className="p-2 rounded-lg bg-blue-50 text-blue-600 shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Schedule & Time
              </span>
              <div className="text-slate-800 font-medium mt-0.5">
                <div>Starts: {formatDate(session.startsAt)}</div>
                <div>Ends: {formatDate(session.endsAt)}</div>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3 text-sm">
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600 shrink-0">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Assigned Room
              </span>
              <div className="text-slate-800 font-medium mt-0.5">
                {session.room}
              </div>
            </div>
          </div>

          {event && (
            <div className="flex items-start gap-3 text-sm border-t border-slate-100 pt-3">
              <div className="p-2 rounded-lg bg-purple-50 text-purple-600 shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div className="w-full">
                <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Belongs To Event
                </span>
                <div className="text-slate-900 font-semibold mt-0.5">
                  {event.title}
                </div>
                <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                  <span>{event.location}</span>
                  <span>•</span>
                  <span className="capitalize">{event.category}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between border-t border-slate-100 pt-4 mt-2">
          {event && (
            <Link
              href={`/events/${session.eventId}/sessions/${session.id}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors"
            >
              <span>Open Dedicated Session Page</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          )}
          <button
            type="button"
            onClick={onClose}
            className="ml-auto px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
