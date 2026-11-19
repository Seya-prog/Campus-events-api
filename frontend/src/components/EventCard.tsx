import Link from "next/link";
import type { Event } from "@/types/event";
import {
  Calendar,
  MapPin,
  Tag,
  ArrowRight,
  CheckCircle2,
  Clock,
  Sparkles,
} from "@/components/icons";

interface EventCardProps {
  event: Event;
}

export function formatDate(dateString: string): string {
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return dateString;
  }
}

export function getCategoryBadgeClass(category: string): string {
  const cat = category.toLowerCase();
  switch (cat) {
    case "technology":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "career":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "arts":
      return "bg-purple-50 text-purple-700 border-purple-200";
    case "sports":
      return "bg-amber-50 text-amber-700 border-amber-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}

export default function EventCard({ event }: EventCardProps) {
  const categoryClass = getCategoryBadgeClass(event.category);
  const formattedDate = formatDate(event.eventDate);

  return (
    <div className="group flex flex-col bg-white rounded-xl border border-slate-200/80 shadow-xs hover:shadow-md hover:border-blue-300 transition-all duration-200 overflow-hidden">
      {/* Top Banner / Tags */}
      <div className="p-5 pb-3">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold capitalize border ${categoryClass}`}
          >
            <Tag className="w-3 h-3" />
            {event.category}
          </span>

          {event.isPublished ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              Published
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
              <Clock className="w-3 h-3 text-amber-600" />
              Draft
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">
          {event.title}
        </h3>

        {/* Short description */}
        <p className="mt-2 text-sm text-slate-600 line-clamp-2 leading-relaxed min-h-[2.5rem]">
          {event.description}
        </p>
      </div>

      {/* Meta Information */}
      <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50 space-y-2 mt-auto text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-blue-500 shrink-0" />
          <span className="font-medium text-slate-700">{formattedDate}</span>
        </div>
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
          <span className="truncate">{event.location}</span>
        </div>
      </div>

      {/* Card Action */}
      <div className="p-4 pt-3 bg-white border-t border-slate-100">
        <Link
          href={`/events/${event.id}`}
          className="flex items-center justify-center gap-1.5 w-full py-2 px-3 rounded-lg bg-slate-100 hover:bg-blue-600 text-slate-700 hover:text-white text-sm font-medium transition-all group-hover:bg-blue-600 group-hover:text-white"
        >
          <span>View Details</span>
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </div>
  );
}
