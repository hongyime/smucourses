import Link from "next/link";
import { Building2, GraduationCap, CheckCircle2 } from "lucide-react";
import rawCourses from "@/data/courses.json";
import { CourseData } from "@/components/CourseCard";
import FloatingActions from "@/components/FloatingActions";
import CourseSchedules from "@/components/CourseSchedules";
import BackButton from "@/components/BackButton";
import BidAnalytics, { CourseBidData } from "@/components/BidAnalytics";
import allBidData from "@/data/bids.json";
import rawUpdates from "@/data/updates.json";
import { FIELD_LABELS, UpdatesHistory, formatValue, historyFor } from "@/lib/updates";
// Help next.js pre-render (SSG) these paths
export async function generateStaticParams() {
  const courses = rawCourses as CourseData[];
  return courses.map((course) => ({
    id: course.id,
  }));
}

export default async function CourseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const courses = rawCourses as CourseData[];
  const course = courses.find((candidate) => candidate.id === id);
  const courseBidData = course
    ? ((allBidData as Record<string, CourseBidData>)[course.code] ?? null)
    : null;
  const courseHistory = course
    ? historyFor((rawUpdates as UpdatesHistory).syncs ?? [], course.code)
    : [];

  if (!course) {
    return (
      <div className="min-h-screen py-20 text-center">
        <h1 className="text-3xl font-bold mb-4">Course Not Found</h1>
        <Link href="/browse" className="text-indigo-400 hover:underline">Return to Course Catalog</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12">
      <div className="container mx-auto px-4 max-w-7xl">
        <div className="mb-8">
          <BackButton />
        </div>

        <div className="glass-panel p-8 md:p-12 animate-fade-in relative overflow-hidden">
          {/* Subtle glow */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none"></div>
          
          <div className="flex items-center gap-3 mb-4">
            <span className="px-3 py-1 bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-semibold rounded border border-indigo-500/30">
              {course.code}
            </span>
            {course.credits?.units && (
              <span className="px-3 py-1 bg-black/5 dark:bg-white/5 text-neutral-700 dark:text-neutral-300 font-medium rounded border border-black/10 dark:border-white/10">
                {course.credits.units} CU
              </span>
            )}
          </div>
          
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 mb-6">
            <h1 className="text-3xl md:text-4xl font-bold text-black dark:text-white leading-tight">
              {course.longName || course.name}
            </h1>
            <div className="shrink-0">
              <FloatingActions id={course.id} namespace="courses" />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-sm text-neutral-600 dark:text-neutral-400 mb-8 pb-8 border-b border-black/10 dark:border-white/10">
            {course.school?.name && (
              <div className="flex items-center gap-2 bg-black/5 dark:bg-black/20 px-3 py-1.5 rounded-lg border border-black/5 dark:border-white/5">
                <Building2 size={16} className="text-blue-600 dark:text-indigo-400" />
                <span>{course.school.name}</span>
              </div>
            )}
            {course.level && (
              <div className="flex items-center gap-2 bg-black/5 dark:bg-black/20 px-3 py-1.5 rounded-lg border border-black/5 dark:border-white/5">
                <GraduationCap size={16} className="text-blue-500 dark:text-blue-400" />
                <span>{course.level}</span>
              </div>
            )}
            {course.gradeMode && (
              <div className="flex items-center gap-2 bg-black/5 dark:bg-black/20 px-3 py-1.5 rounded-lg border border-black/5 dark:border-white/5">
                <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400" />
                <span>{course.gradeMode}</span>
              </div>
            )}
          </div>

          <div className="mb-10">
            <h2 className="text-xl font-bold mb-4 text-black dark:text-white">Course Description</h2>
            <div className="prose prose-neutral dark:prose-invert max-w-none text-neutral-700 dark:text-neutral-300 leading-relaxed">
              {course.description ? (
                <p>{course.description}</p>
              ) : (
                <p className="italic text-neutral-500">No description available.</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
            {course.areas && course.areas.length > 0 && (
              <div>
                <h3 className="text-lg font-bold mb-3 text-black dark:text-white">Fulfills Areas</h3>
                <ul className="space-y-2">
                  {course.areas.map((area: string, i: number) => (
                    <li key={i} className="flex items-start gap-2 text-neutral-700 dark:text-neutral-300">
                      <span className="text-blue-600 dark:text-indigo-400 mt-1">•</span>
                      {area}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            
            {course.tracks && course.tracks.length > 0 && (
              <div>
                <h3 className="text-lg font-bold mb-3 text-black dark:text-white">Fulfills Tracks</h3>
                <ul className="space-y-2">
                  {course.tracks.map((track: string, i: number) => (
                    <li key={i} className="flex items-start gap-2 text-neutral-700 dark:text-neutral-300">
                      <span className="text-emerald-600 dark:text-emerald-400 mt-1">•</span>
                      {track}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="md:col-span-2">
              <CourseSchedules schedules={course.schedules ?? []} />
            </div>
            
            <div className="md:col-span-2">
              <BidAnalytics data={courseBidData} />
            </div>
          </div>

          {courseHistory.length > 0 && (
            <div className="mt-10">
              <h2 className="text-xl font-bold mb-4 text-black dark:text-white">Change History</h2>
              <ul className="space-y-3">
                {courseHistory.map((entry) => (
                  <li key={entry.date} className="bg-black/5 dark:bg-white/5 rounded-lg px-4 py-3 text-sm">
                    <span className="font-semibold text-neutral-800 dark:text-neutral-200">{entry.date}</span>
                    <span
                      className={`ml-3 px-2 py-0.5 rounded text-xs font-semibold ${
                        entry.type === "added"
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          : entry.type === "removed"
                            ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                            : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                      }`}
                    >
                      {entry.type}
                    </span>
                    {entry.fields && (
                      <ul className="mt-2 space-y-1 text-neutral-600 dark:text-neutral-400">
                        {Object.entries(entry.fields).map(([field, change]) => (
                          <li key={field}>
                            <span className="font-medium text-neutral-700 dark:text-neutral-300">
                              {FIELD_LABELS[field] ?? field}:
                            </span>{" "}
                            {formatValue(change.from)} → {formatValue(change.to)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
              <Link href="/updates" className="inline-block mt-3 text-sm text-indigo-500 hover:underline">
                View all catalog updates →
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
