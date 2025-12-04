"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

interface Course {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

interface Section {
  id: string;
  title: string;
  year: number | null;
  semester: string | null;
  term: string | null;
  created_at: string;
}

interface Page {
  id: string;
  title: string;
  created_at: string;
}

interface Block {
  id: string;
  title: string | null;
  content: string | null;
}

interface SectionContentState {
  loading: boolean;
  error: string | null;
  pages: Array<{
    page: Page;
    blocks: Block[];
  }>;
}

export default function CourseSectionsPage() {
  const params = useParams<{ courseId: string }>();
  const courseId = params?.courseId;
  const [course, setCourse] = useState<Course | null>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedSections, setExpandedSections] = useState<
    Record<string, boolean>
  >({});
  const [sectionContent, setSectionContent] = useState<
    Record<string, SectionContentState>
  >({});

  useEffect(() => {
    if (!courseId) {
      setError("Course ID is missing from the URL.");
      setLoading(false);
      return;
    }

    async function fetchData() {
      try {
        setLoading(true);
        setError(null);

        const [courseResponse, sectionsResponse] = await Promise.all([
          fetch(`/api/courses/${courseId}`),
          fetch(`/api/sections?course_id=${courseId}`),
        ]);

        if (!courseResponse.ok) {
          const errorData = await courseResponse.json().catch(() => ({}));
          throw new Error(
            errorData.error ||
              `Course request failed with status ${courseResponse.status}`
          );
        }

        if (!sectionsResponse.ok) {
          const errorData = await sectionsResponse.json().catch(() => ({}));
          throw new Error(
            errorData.error ||
              `Sections request failed with status ${sectionsResponse.status}`
          );
        }

        const courseData = await courseResponse.json();
        const sectionsData = await sectionsResponse.json();

        setCourse(courseData);
        setSections(sectionsData);
      } catch (err) {
        console.error("Error loading course sections:", err);
        setError(
          err instanceof Error ? err.message : "Failed to load sections"
        );
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [courseId]);

  useEffect(() => {
    if (sections.length === 0) {
      return;
    }

    setExpandedSections((prev) => {
      const next = { ...prev };
      sections.forEach((section) => {
        next[section.id] = true;
      });
      return next;
    });

    sections.forEach((section) => {
      if (!sectionContent[section.id]) {
        void loadSectionContent(section.id);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sections]);

  const loadSectionContent = async (sectionId: string) => {
    setSectionContent((prev) => ({
      ...prev,
      [sectionId]: { loading: true, error: null, pages: [] },
    }));

    try {
      const pagesResponse = await fetch(`/api/pages?section_id=${sectionId}`);
      const pagesData = await pagesResponse.json();

      if (!pagesResponse.ok) {
        throw new Error(
          pagesData.error ||
            `Failed to load pages (status ${pagesResponse.status})`
        );
      }

      const pagesWithBlocks = await Promise.all(
        pagesData.map(async (page: Page) => {
          const blocksResponse = await fetch(`/api/blocks?page_id=${page.id}`);
          const blocksData = await blocksResponse.json();

          if (!blocksResponse.ok) {
            throw new Error(
              blocksData.error ||
                `Failed to load blocks (status ${blocksResponse.status})`
            );
          }

          return { page, blocks: blocksData as Block[] };
        })
      );

      setSectionContent((prev) => ({
        ...prev,
        [sectionId]: {
          loading: false,
          error: null,
          pages: pagesWithBlocks,
        },
      }));
    } catch (err) {
      console.error("Failed to load section content:", err);
      setSectionContent((prev) => ({
        ...prev,
        [sectionId]: {
          loading: false,
          error: err instanceof Error ? err.message : "Failed to load content",
          pages: [],
        },
      }));
    }
  };

  const handleToggleSection = (sectionId: string) => {
    const nextExpanded = !expandedSections[sectionId];
    setExpandedSections((prev) => ({
      ...prev,
      [sectionId]: nextExpanded,
    }));

    if (nextExpanded && !sectionContent[sectionId]) {
      void loadSectionContent(sectionId);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4" />
          <p className="text-xl text-gray-600">Loading sections...</p>
        </div>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 max-w-md w-full">
          <h2 className="text-xl font-semibold text-red-800 mb-2">
            Something went wrong
          </h2>
          <p className="text-red-600 mb-4">
            {error || "The requested course could not be found."}
          </p>
          <div className="flex justify-between">
            <Link
              href="/courses"
              className="px-4 py-2 bg-gray-100 text-gray-800 rounded-lg hover:bg-gray-200 transition"
            >
              Back to Courses
            </Link>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col gap-4">
          <Link
            href="/courses"
            className="text-blue-600 hover:text-blue-700 inline-flex items-center gap-2 text-sm font-medium"
          >
            <span aria-hidden="true">←</span> Back to Courses
          </Link>

          <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-100">
            <p className="text-sm uppercase tracking-widest text-blue-600 font-semibold mb-3">
              Course
            </p>
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              {course.title}
            </h1>
            <div className="flex flex-wrap gap-6 text-gray-500 text-sm">
              <p>
                Created{" "}
                {new Date(course.created_at).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg border border-gray-100">
          <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
            <div>
              <h2 className="text-2xl font-semibold text-gray-900">
                Sections
              </h2>
              <p className="text-gray-500 text-sm">
                {sections.length}{" "}
                {sections.length === 1 ? "section" : "sections"} available
              </p>
            </div>
          </div>

          {sections.length === 0 ? (
            <div className="px-6 py-12 text-center text-gray-500">
              No sections found for this course.
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {sections.map((section) => {
                const content = sectionContent[section.id];
                const expanded = expandedSections[section.id];

                return (
                  <div key={section.id} className="px-6 py-5 space-y-4">
                    <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          {section.title}
                        </h3>
                        <div className="flex flex-wrap gap-4 text-sm text-gray-500 mt-1">
                          {section.year && (
                            <span className="inline-flex items-center gap-1">
                              <span role="img" aria-label="calendar">
                                📅
                              </span>
                              {section.year}
                            </span>
                          )}
                          {section.semester && (
                            <span className="inline-flex items-center gap-1">
                              <span role="img" aria-label="semester">
                                🗓️
                              </span>
                              {section.semester}
                            </span>
                          )}
                          {section.term && (
                            <span className="inline-flex items-center gap-1">
                              <span role="img" aria-label="term">
                                📘
                              </span>
                              {section.term}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col gap-2 text-sm text-gray-500 md:items-end">
                        <span>
                          Created{" "}
                          {new Date(
                            section.created_at
                          ).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                        <button
                          onClick={() => handleToggleSection(section.id)}
                          className="inline-flex items-center justify-center px-4 py-2 rounded-xl border border-blue-600 text-blue-600 font-semibold hover:bg-blue-50 transition"
                        >
                          {expanded ? "Hide pages" : "Show pages"}
                        </button>
                      </div>
                    </div>

                    {expanded && (
                      <div className="bg-gray-50 rounded-xl p-4 space-y-4 border border-gray-100">
                        {content?.loading && (
                          <div className="text-gray-500 text-sm">
                            Loading pages...
                          </div>
                        )}
                        {content?.error && (
                          <div className="flex flex-col gap-2">
                            <p className="text-sm text-red-600">
                              {content.error}
                            </p>
                            <button
                              onClick={() => loadSectionContent(section.id)}
                              className="self-start px-3 py-1.5 rounded-lg bg-red-600 text-white text-sm hover:bg-red-700 transition"
                            >
                              Try again
                            </button>
                          </div>
                        )}
                        {!content?.loading &&
                          !content?.error &&
                          (content?.pages?.length ?? 0) === 0 && (
                            <p className="text-sm text-gray-500">
                              No pages found for this section.
                            </p>
                          )}
                        {!content?.loading &&
                          !content?.error &&
                          content?.pages?.map(({ page, blocks }) => (
                            <div
                              key={page.id}
                              className="bg-white rounded-xl p-4 border border-gray-200 space-y-3"
                            >
                              <div>
                                <p className="text-xs uppercase tracking-wide text-gray-400">
                                  Page
                                </p>
                                <h4 className="text-lg font-semibold text-gray-900">
                                  {page.title}
                                </h4>
                              </div>
                              {blocks.length === 0 ? (
                                <p className="text-sm text-gray-500">
                                  No blocks yet for this page.
                                </p>
                              ) : (
                                <div className="space-y-3">
                                  {blocks.map((block) => (
                                    <div
                                      key={block.id}
                                      className="border border-gray-100 rounded-lg p-3 bg-gray-50"
                                    >
                                      <p className="text-sm font-semibold text-gray-800">
                                        {block.title || "Untitled block"}
                                      </p>
                                      <p className="text-sm text-gray-600 whitespace-pre-line mt-1">
                                        {block.content || "No content."}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

