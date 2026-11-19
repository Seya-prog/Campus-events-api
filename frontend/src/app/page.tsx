import Link from "next/link";
import { getUpcomingEvents } from "@/services/eventService";
import EventCard from "@/components/EventCard";
import type { Event } from "@/types/event";
import {
  Calendar,
  Sparkles,
  ArrowRight,
  Compass,
  AlertCircle,
  PlusCircle,
  Users,
  Building,
  GraduationCap,
} from "@/components/icons";


export default async function HomePage() {
  let upcomingEvents: Event[] = [];
  let error: string | null = null;

  try {
    upcomingEvents = await getUpcomingEvents();
  } catch (err: any) {
    error =
      err?.message ||
      "Could not connect to the Campus Events API. Please ensure the backend server is running.";
  }

  return (
    <div className="flex flex-col">
      {/* Hero Welcome Section */}
      <section className="relative overflow-hidden bg-linear-to-b from-blue-900 via-indigo-900 to-slate-900 text-white py-20 lg:py-28">
        {/* Decorative background glow */}
        <div className="absolute inset-0 opacity-20 pointer-events-none">
          <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-blue-500 blur-3xl" />
          <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-purple-500 blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-400/20 text-blue-300 text-xs font-semibold uppercase tracking-wider mb-6">
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            <span>Campus Community Portal</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight max-w-3xl mx-auto leading-tight">
            Discover What&apos;s Happening on{" "}
            <span className="text-transparent bg-clip-text bg-linear-to-r from-blue-400 to-teal-300">
              Campus
            </span>
          </h1>

          <p className="mt-5 text-lg sm:text-xl text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Find hands-on workshops, engineering hackathons, career fairs, sports
            tournaments, and student activities — all in one central place.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/events"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-base shadow-lg shadow-blue-600/30 transition-all hover:scale-[1.02]"
            >
              <Compass className="w-5 h-5" />
              <span>Explore All Events</span>
            </Link>

            <Link
              href="/events/create-event"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/20 font-semibold text-base backdrop-blur-sm transition-all"
            >
              <PlusCircle className="w-5 h-5" />
              <span>Host a New Event</span>
            </Link>
          </div>

          {/* Quick Highlight Cards */}
          <div className="mt-14 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto text-left">
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs">
              <GraduationCap className="w-6 h-6 text-blue-400 mb-2" />
              <h3 className="font-semibold text-sm text-white">Skill Workshops</h3>
              <p className="text-xs text-slate-300 mt-1">
                Learn modern tech, cloud computing, and AI from campus mentors.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs">
              <Building className="w-6 h-6 text-teal-400 mb-2" />
              <h3 className="font-semibold text-sm text-white">Career Fairs</h3>
              <p className="text-xs text-slate-300 mt-1">
                Network with top hiring companies and find internships.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs">
              <Users className="w-6 h-6 text-purple-400 mb-2" />
              <h3 className="font-semibold text-sm text-white">Student Life</h3>
              <p className="text-xs text-slate-300 mt-1">
                Art showcases, athletics competitions, and club orientations.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Upcoming Events Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 text-blue-600 text-xs font-bold uppercase tracking-wider">
              <Calendar className="w-4 h-4" />
              <span>Happening Soon</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              Upcoming Events
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Events scheduled for today and future campus dates.
            </p>
          </div>

          <Link
            href="/events"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-800 transition-colors"
          >
            <span>View All Events</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Error State */}
        {error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 sm:p-8 text-center max-w-xl mx-auto">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-red-900">
              Unable to load upcoming events
            </h3>
            <p className="text-sm text-red-700 mt-1 max-w-md mx-auto">{error}</p>
            <p className="text-xs text-red-500 mt-3">
              Check if the NestJS backend is running on{" "}
              <code>{process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3000/api"}</code>
            </p>
          </div>
        ) : upcomingEvents.length === 0 ? (
          /* Empty State */
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center max-w-md mx-auto shadow-xs">
            <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
              <Calendar className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">
              No upcoming events found
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              No events are currently scheduled for upcoming dates. Check back later!
            </p>
            <div className="mt-5">
              <Link
                href="/events/create-event"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold shadow-xs hover:bg-blue-700 transition-colors"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Create First Event</span>
              </Link>
            </div>
          </div>
        ) : (
          /* Events Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {upcomingEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
