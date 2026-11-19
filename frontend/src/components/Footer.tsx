import Link from "next/link";
import { Calendar } from "@/components/icons";

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-400 border-t border-slate-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Info */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5 text-white font-bold text-lg">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white">
                <Calendar className="w-4 h-4" />
              </div>
              <span>CAMPUS EVENTS</span>
            </div>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              Discover workshops, hackathons, guest lectures, career fairs, and
              student clubs across campus. Stay connected and never miss an event.
            </p>
            <div className="text-xs text-slate-600">
              Connected to NestJS Campus Events REST API (Native Fetch Integration).
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-3">
              Navigation
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/" className="hover:text-white transition-colors">
                  Home / Dashboard
                </Link>
              </li>
              <li>
                <Link
                  href="/events"
                  className="hover:text-white transition-colors"
                >
                  Explore All Events
                </Link>
              </li>
              <li>
                <Link
                  href="/events/create-event"
                  className="hover:text-white transition-colors"
                >
                  Create New Event
                </Link>
              </li>
            </ul>
          </div>

          {/* Categories */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-3">
              Popular Categories
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href="/events?category=technology"
                  className="hover:text-white transition-colors"
                >
                  Technology & Coding
                </Link>
              </li>
              <li>
                <Link
                  href="/events?category=career"
                  className="hover:text-white transition-colors"
                >
                  Career & Networking
                </Link>
              </li>
              <li>
                <Link
                  href="/events?category=arts"
                  className="hover:text-white transition-colors"
                >
                  Arts & Culture
                </Link>
              </li>
              <li>
                <Link
                  href="/events?category=sports"
                  className="hover:text-white transition-colors"
                >
                  Sports & Wellness
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p>© {new Date().getFullYear()} Campus Events Web Application. Next.js + TypeScript + NestJS API.</p>
          <div className="flex items-center gap-1 text-slate-600">
            <span>Built for CodeOps Module 4 Student Project</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
