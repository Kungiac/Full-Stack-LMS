"use client";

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
  course_id: string;
}

interface Page {
  id: string;
  title: string;
}

interface Block {
  id: string;
  title: string;
  content: string;
  order: number;
}

export default function StudentDashboardPage() {
  const params = useParams<{ username: string }>();
  const router = useRouter();
  const [courses, setCourses] = useState<Course[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [pages, setPages] = useState<Page[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [studentUsername, setStudentUsername] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null);
  const [showCourseDropdown, setShowCourseDropdown] = useState(false);
  const [loadingPages, setLoadingPages] = useState(false);
  const [loadingBlocks, setLoadingBlocks] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const handleSignOut = async () => {
    try {
      await fetch("/api/auth/session", { method: "DELETE" });
      window.location.href = "/login";
    } catch (err) {
      console.error("Sign out failed:", err);
    }
  };

  useEffect(() => {
    async function fetchCourses() {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch("/api/student/courses");

        if (response.status === 401) {
          router.replace("/login");
          return;
        }

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error ||
              `Failed to load enrolled courses (status ${response.status})`
          );
        }

        setStudentUsername(data.username);

        setCourses(Array.isArray(data.courses) ? data.courses : []);
      } catch (err) {
        console.error("Error loading student courses:", err);
        setError(
          err instanceof Error ? err.message : "Failed to load courses."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchCourses();
  }, [params?.username, router]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowCourseDropdown(false);
      }
    }

    if (showCourseDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showCourseDropdown]);

  const handleCourseSelect = async (courseId: string) => {
    setSelectedCourseId(courseId);
    setShowCourseDropdown(false);
    setLoadingPages(true);
    setPages([]);
    setBlocks([]);
    setSelectedPageId(null);

    try {
      const response = await fetch(`/api/sections?course_id=${courseId}`);
      if (response.ok) {
        const sectionsData = await response.json();
        setSections(sectionsData);
        
        // Fetch pages from all sections
        const allPages: Page[] = [];
        for (const section of sectionsData) {
          const pagesResponse = await fetch(`/api/pages?section_id=${section.id}`);
          if (pagesResponse.ok) {
            const sectionPages = await pagesResponse.json();
            allPages.push(...sectionPages);
          }
        }
        
        setPages(allPages);
        
        // Auto-select first page
        if (allPages.length > 0) {
          await handlePageSelect(allPages[0].id);
        }
      } else {
        setSections([]);
        setPages([]);
      }
    } catch (err) {
      console.error("Error fetching course content:", err);
      setSections([]);
      setPages([]);
    } finally {
      setLoadingPages(false);
    }
  };

  const handlePageSelect = async (pageId: string) => {
    setSelectedPageId(pageId);
    setLoadingBlocks(true);
    
    try {
      const response = await fetch(`/api/blocks?page_id=${pageId}`);
      if (response.ok) {
        const data = await response.json();
        setBlocks(data.sort((a: Block, b: Block) => a.order - b.order));
      } else {
        setBlocks([]);
      }
    } catch (err) {
      console.error("Error fetching blocks:", err);
      setBlocks([]);
    } finally {
      setLoadingBlocks(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-slate-700 mb-4"></div>
          <p className="text-xl text-slate-600">Loading courses...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md">
          <h2 className="text-xl font-semibold text-red-800 mb-2">Error</h2>
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const selectedCourse = courses.find(c => c.id === selectedCourseId);
  const selectedPage = pages.find(p => p.id === selectedPageId);
  const currentPageIndex = pages.findIndex(p => p.id === selectedPageId);
  const canGoPrevious = currentPageIndex > 0;
  const canGoNext = currentPageIndex >= 0 && currentPageIndex < pages.length - 1;

  const handlePreviousPage = () => {
    if (canGoPrevious) {
      handlePageSelect(pages[currentPageIndex - 1].id);
    }
  };

  const handleNextPage = () => {
    if (canGoNext) {
      handlePageSelect(pages[currentPageIndex + 1].id);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-slate-50">
      {/* Top Navigation Bar */}
      <div className="bg-slate-800 text-white px-6 py-3 shadow-lg flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-8 h-8 bg-gradient-to-br from-slate-600 to-slate-900 rounded-lg"></div>
          <span className="text-lg font-semibold">Student Portal</span>
        </div>
        <div className="relative">
          <button
            onClick={() => setShowProfileDropdown(!showProfileDropdown)}
            className="flex items-center gap-3 px-4 py-2 rounded-lg hover:bg-slate-700 transition"
          >
            <div className="w-8 h-8 bg-slate-600 rounded-full flex items-center justify-center font-bold">
              {studentUsername.charAt(0).toUpperCase()}
            </div>
            <span className="text-sm font-medium">{studentUsername}</span>
          </button>
          {showProfileDropdown && (
            <div className="absolute right-0 top-full mt-2 bg-white text-slate-800 rounded-lg shadow-lg border border-slate-200 py-2 min-w-[200px] z-50">
              <button
                onClick={handleSignOut}
                className="w-full px-4 py-2 text-left hover:bg-slate-100 transition text-red-600 font-medium"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar - 1/4 width */}
        <div className="w-1/4 bg-white border-r border-slate-200 overflow-y-auto p-6">
          <div className="space-y-6">
            {/* Course Selector */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-3">
                Select Course
              </label>
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => {
                    console.log('Dropdown clicked. Current state:', showCourseDropdown);
                    console.log('Courses in state when clicking:', courses);
                    console.log('Courses length when clicking:', courses.length);
                    setShowCourseDropdown(!showCourseDropdown);
                  }}
                  className="w-full px-4 py-3 bg-white border-2 border-slate-300 rounded-lg flex items-center justify-between hover:border-slate-400 transition focus:outline-none focus:border-slate-700"
                >
                  <span className="font-medium text-slate-900">
                    {selectedCourse ? selectedCourse.title : "Choose a course..."}
                  </span>
                  <svg
                    className={`w-5 h-5 text-slate-600 transition-transform ${
                      showCourseDropdown ? "rotate-180" : ""
                    }`}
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

                {showCourseDropdown && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-300 rounded-lg shadow-lg z-50 max-h-60 overflow-y-auto">
                    {courses.length === 0 ? (
                      <div className="px-4 py-3 text-slate-500">No courses available</div>
                    ) : (
                      courses.map((course) => (
                        <button
                          key={course.id}
                          onClick={() => handleCourseSelect(course.id)}
                          className={`w-full px-4 py-3 text-left hover:bg-slate-100 transition ${
                            selectedCourseId === course.id
                              ? "bg-slate-100 border-l-4 border-slate-700"
                              : ""
                          }`}
                        >
                          <div className="font-medium text-slate-900">{course.title}</div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Pages List */}
            {selectedCourse && (
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-3">
                  Pages
                </label>
                {loadingPages ? (
                  <div className="flex items-center gap-2 py-4">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-slate-700"></div>
                    <p className="text-sm text-slate-600">Loading...</p>
                  </div>
                ) : pages.length > 0 ? (
                  <div className="space-y-2">
                    {pages.map((page) => (
                      <div
                        key={page.id}
                        onClick={() => handlePageSelect(page.id)}
                        className={`w-full px-4 py-3 text-left rounded-lg transition cursor-pointer ${
                          selectedPageId === page.id
                            ? "bg-slate-700 text-white"
                            : "bg-slate-50 text-slate-800 hover:bg-slate-100"
                        }`}
                      >
                        <div className="font-medium text-sm truncate flex items-center gap-2">
                          <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" />
                          </svg>
                          <span className="truncate">{page.title || "Untitled"}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500 py-4">No pages available</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Content Area - 3/4 width */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {selectedPage ? (
            <>
              {/* Page Header */}
              <div className="bg-white border-b border-slate-200 px-8 py-6 flex items-center justify-between">
                <button
                  onClick={handlePreviousPage}
                  disabled={!canGoPrevious}
                  className={`p-2 rounded-lg transition ${
                    canGoPrevious
                      ? "hover:bg-slate-100 text-slate-700"
                      : "text-slate-300 cursor-not-allowed"
                  }`}
                  title="Previous page"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>

                <h1 className="text-2xl font-bold text-slate-900">{selectedPage.title}</h1>

                <button
                  onClick={handleNextPage}
                  disabled={!canGoNext}
                  className={`p-2 rounded-lg transition ${
                    canGoNext
                      ? "hover:bg-slate-100 text-slate-700"
                      : "text-slate-300 cursor-not-allowed"
                  }`}
                  title="Next page"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>

              {/* Blocks Content - Scrollable */}
              <div className="flex-1 overflow-y-auto bg-slate-50 p-8">
                {loadingBlocks ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                      <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-slate-700 mb-3"></div>
                      <p className="text-slate-600">Loading content...</p>
                    </div>
                  </div>
                ) : blocks.length > 0 ? (
                  <div className="max-w-4xl space-y-6">
                    {blocks.map((block) => (
                      <div
                        key={block.id}
                        className="bg-white rounded-lg border border-slate-200 shadow-sm p-6"
                      >
                        {/* Block Title */}
                        <div className="mb-3">
                          <h3 className="text-xl font-semibold text-slate-900">
                            {block.title || "Untitled"}
                          </h3>
                        </div>

                        {/* Block Content */}
                        <div className="text-slate-700 whitespace-pre-wrap leading-relaxed">
                          {block.content || "No content available."}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center justify-center py-12">
                    <p className="text-slate-500 text-lg">No content blocks available for this page.</p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center max-w-md">
                <svg className="w-24 h-24 mx-auto text-slate-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
                <h2 className="text-2xl font-semibold text-slate-700 mb-2">
                  {selectedCourse ? "Select a Page" : "Select a Course"}
                </h2>
                <p className="text-slate-500">
                  {selectedCourse
                    ? "Choose a page from the sidebar to view its content"
                    : "Choose a course from the dropdown to get started"}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

