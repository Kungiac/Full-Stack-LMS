"use client";

import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";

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

interface Block {
  id: string;
  title: string | null;
  content: string | null;
  created_at: string;
  updated_at: string;
}

interface Page {
  id: string;
  title: string;
  created_at: string;
}

interface PageWithBlocks {
  page: Page;
  blocks: Block[];
}

export default function CourseHomePage() {
  const params = useParams<{ courseId: string }>();
  const router = useRouter();
  const courseId = params?.courseId;
  const [course, setCourse] = useState<Course | null>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [pagesWithBlocks, setPagesWithBlocks] = useState<PageWithBlocks[]>([]);
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const handleSignOut = async () => {
    try {
      await fetch("/api/auth/session", { method: "DELETE" });
      router.push("/login");
    } catch (err) {
      console.error("Sign out failed:", err);
    }
  };

  // Close profile menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false);
      }
    }

    if (showProfileMenu) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showProfileMenu]);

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

        // Fetch course
        const courseResponse = await fetch(`/api/courses/${courseId}`);
        if (!courseResponse.ok) {
          const errorData = await courseResponse.json().catch(() => ({}));
          throw new Error(
            errorData.error ||
              `Course request failed with status ${courseResponse.status}`
          );
        }
        const courseData = await courseResponse.json();
        setCourse(courseData);

        // Fetch sections for this course
        const sectionsResponse = await fetch(
          `/api/sections?course_id=${courseId}`
        );
        if (!sectionsResponse.ok) {
          const errorData = await sectionsResponse.json().catch(() => ({}));
          throw new Error(
            errorData.error ||
              `Sections request failed with status ${sectionsResponse.status}`
          );
        }
        const sectionsData = await sectionsResponse.json();
        setSections(sectionsData);

        // Set first section as default
        if (sectionsData.length > 0) {
          setSelectedSectionId(sectionsData[0].id);
        }
      } catch (err) {
        console.error("Error loading course home:", err);
        setError(
          err instanceof Error ? err.message : "Failed to load course content"
        );
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [courseId]);

    useEffect(() => {
      if (!selectedSectionId) return;

      async function fetchSectionContent() {
        try {
          const pagesResponse = await fetch(
            `/api/pages?section_id=${selectedSectionId}`
          );
          if (!pagesResponse.ok) {
            console.warn(
              `Failed to load pages for section ${selectedSectionId}`,
              pagesResponse.status
            );
            setPagesWithBlocks([]);
            return;
          }

          const pages = await pagesResponse.json();
          const pagesWithBlocksData: PageWithBlocks[] = [];

          for (const page of pages) {
            const blocksResponse = await fetch(`/api/blocks?page_id=${page.id}`);
            if (!blocksResponse.ok) {
              console.warn(
                `Failed to load blocks for page ${page.id}`,
                blocksResponse.status
              );
              continue;
            }

            const blocks = await blocksResponse.json();
            pagesWithBlocksData.push({ page, blocks });
          }

          setPagesWithBlocks(pagesWithBlocksData);
          // Auto-select first page
          if (pagesWithBlocksData.length > 0) {
            setSelectedPageId((prev) => prev || pagesWithBlocksData[0].page.id);
          }
        } catch (err) {
          console.error("Error loading section content:", err);
        }
      }

      fetchSectionContent();
    }, [selectedSectionId]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Menu Bar */}
      <div className="bg-white shadow border-b border-slate-200 sticky top-0 z-50">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.back()}
              className="text-slate-600 hover:text-slate-900 transition"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                {course?.title || "Loading..."}
              </h1>
            </div>
          </div>

          {/* Profile Dropdown on Right */}
          <div className="relative" ref={profileMenuRef}>
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 transition text-slate-900 font-medium"
            >
              <div className="w-8 h-8 bg-gradient-to-br from-slate-600 to-slate-900 rounded-full" />
              <span>Profile</span>
              <svg
                className={`w-4 h-4 transition ${showProfileMenu ? "rotate-180" : ""}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 14l-7 7m0 0l-7-7m7 7V3"
                />
              </svg>
            </button>

            {/* Dropdown Menu */}
            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-slate-200 py-2 z-10">
                <button
                  onClick={handleSignOut}
                  className="w-full text-left px-4 py-2 text-slate-700 hover:bg-slate-100 transition font-medium flex items-center gap-2"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                    />
                  </svg>
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex">
        {/* Left Sidebar - Sections and Pages */}
        <div className="w-64 bg-white shadow-md border-r border-slate-200 p-4 overflow-y-auto">
          {/* Section Selector */}
          <div className="mb-6">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700 mb-3">
              Sections
            </h2>
            {sections.length === 0 ? (
              <p className="text-slate-500 text-sm">No sections available</p>
            ) : (
              <select
                value={selectedSectionId || ""}
                onChange={(e) => setSelectedSectionId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-slate-700"
              >
                <option value="">Select a section...</option>
                {sections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.title}
                    {section.semester && ` - ${section.semester}`}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Pages List */}
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700 mb-3">
              Pages
            </h2>
            {pagesWithBlocks.length === 0 ? (
              <p className="text-slate-500 text-sm">
                {selectedSectionId
                  ? "No pages available for this section"
                  : "Select a section to view pages"}
              </p>
            ) : (
              <div className="space-y-2">
                {pagesWithBlocks.map((pwb) => (
                  <button
                    key={pwb.page.id}
                    onClick={() => setSelectedPageId(pwb.page.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg transition font-medium text-sm ${
                      selectedPageId === pwb.page.id
                        ? "bg-slate-700 text-white"
                        : "bg-slate-100 text-slate-900 hover:bg-slate-200"
                    }`}
                  >
                    {pwb.page.title}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Content Area - Display Selected Page with All Blocks */}
        <div className="flex-1 overflow-y-auto p-8">
          {selectedPageId ? (
            (() => {
              const selectedPage = pagesWithBlocks.find((pwb) => pwb.page.id === selectedPageId);
              if (!selectedPage) {
                return (
                  <div className="text-center py-12 bg-white rounded-lg shadow border border-slate-200">
                    <p className="text-slate-600">Page not found.</p>
                  </div>
                );
              }

              return (
                <div className="space-y-6 max-w-4xl">
                  {/* Page Header */}
                  <div className="bg-gradient-to-r from-slate-700 to-slate-900 rounded-lg shadow-md p-6 text-white">
                    <h2 className="text-3xl font-bold">{selectedPage.page.title}</h2>
                    <p className="text-sm text-slate-300 mt-2">
                      {new Date(selectedPage.page.created_at).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  </div>

                  {/* Blocks */}
                  {selectedPage.blocks.length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-lg shadow border border-slate-200">
                      <p className="text-slate-600">No blocks available for this page.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {selectedPage.blocks.map((block) => (
                        <div
                          key={block.id}
                          className="bg-white rounded-lg shadow border border-slate-200 overflow-hidden hover:shadow-md transition"
                        >
                          <div className="bg-slate-50 border-b border-slate-200 p-4">
                            <h3 className="text-lg font-semibold text-slate-900">
                              {block.title || "Untitled Block"}
                            </h3>
                            <p className="text-xs text-slate-500 mt-1">
                              {new Date(block.created_at).toLocaleDateString("en-US", {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                          </div>
                          <div className="p-4">
                            {block.content ? (
                              <div className="text-slate-700 whitespace-pre-wrap leading-relaxed">
                                {block.content}
                              </div>
                            ) : (
                              <div className="text-slate-500 italic">No content for this block.</div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()
          ) : (
            <div className="text-center py-12 bg-white rounded-lg shadow border border-slate-200">
              <p className="text-xl text-slate-600">Select a page to view its content.</p>
              <p className="text-slate-400 mt-2">Choose from the pages list on the left.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
