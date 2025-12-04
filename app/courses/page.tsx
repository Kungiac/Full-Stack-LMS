"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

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

export default function CoursesPage() {
  const router = useRouter();
  const [courses, setCourses] = useState<Course[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [pages, setPages] = useState<Page[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [teacherUsername, setTeacherUsername] = useState<string>("");
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null);
  const [showCourseDropdown, setShowCourseDropdown] = useState(false);
  const [loadingPages, setLoadingPages] = useState(false);
  const [loadingBlocks, setLoadingBlocks] = useState(false);
  const [draggedBlockId, setDraggedBlockId] = useState<string | null>(null);
  const [draggedPageId, setDraggedPageId] = useState<string | null>(null);
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [editingField, setEditingField] = useState<'title' | 'content' | null>(null);
  const [editValue, setEditValue] = useState<string>("");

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
        
        // Fetch session to get username
        const sessionResponse = await fetch("/api/auth/session");
        if (sessionResponse.ok) {
          const sessionData = await sessionResponse.json();
          setTeacherUsername(sessionData.session?.username || "");
        }
        
        const response = await fetch("/api/courses");
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        setCourses(data);
      } catch (err) {
        console.error("Error fetching courses:", err);
        setError(err instanceof Error ? err.message : "Failed to fetch courses");
      } finally {
        setLoading(false);
      }
    }

    fetchCourses();
  }, []);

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

  const handleDragStart = (e: React.DragEvent, blockId: string) => {
    setDraggedBlockId(blockId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = async (e: React.DragEvent, targetBlockId: string) => {
    e.preventDefault();
    
    if (!draggedBlockId || draggedBlockId === targetBlockId || !selectedPageId) {
      setDraggedBlockId(null);
      return;
    }

    const draggedIndex = blocks.findIndex(b => b.id === draggedBlockId);
    const targetIndex = blocks.findIndex(b => b.id === targetBlockId);

    if (draggedIndex === -1 || targetIndex === -1) {
      setDraggedBlockId(null);
      return;
    }

    // Reorder blocks array
    const newBlocks = [...blocks];
    const [draggedBlock] = newBlocks.splice(draggedIndex, 1);
    newBlocks.splice(targetIndex, 0, draggedBlock);

    // Update order values
    const updatedBlocks = newBlocks.map((block, index) => ({
      ...block,
      order: index
    }));

    setBlocks(updatedBlocks);
    setDraggedBlockId(null);

    // Update order in database
    try {
      await fetch('/api/blocks/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          page_id: selectedPageId,
          blocks: updatedBlocks.map(b => ({ id: b.id, order: b.order }))
        })
      });
    } catch (err) {
      console.error('Error updating block order:', err);
    }
  };

  const handlePageDragStart = (e: React.DragEvent, pageId: string) => {
    setDraggedPageId(pageId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handlePageDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handlePageDrop = async (e: React.DragEvent, targetPageId: string) => {
    e.preventDefault();
    
    if (!draggedPageId || draggedPageId === targetPageId) {
      setDraggedPageId(null);
      return;
    }

    const draggedIndex = pages.findIndex(p => p.id === draggedPageId);
    const targetIndex = pages.findIndex(p => p.id === targetPageId);

    if (draggedIndex === -1 || targetIndex === -1) {
      setDraggedPageId(null);
      return;
    }

    // Reorder pages array
    const newPages = [...pages];
    const [draggedPage] = newPages.splice(draggedIndex, 1);
    newPages.splice(targetIndex, 0, draggedPage);

    setPages(newPages);
    setDraggedPageId(null);

    // Update order in database (optional - you can store page order if needed)
    // For now, just update the local state
  };

  const handleStartEdit = (blockId: string, field: 'title' | 'content', currentValue: string) => {
    setEditingBlockId(blockId);
    setEditingField(field);
    setEditValue(currentValue);
  };

  const handleCancelEdit = () => {
    setEditingBlockId(null);
    setEditingField(null);
    setEditValue("");
  };

  const handleSaveEdit = async () => {
    if (!editingBlockId || !editingField) return;

    try {
      const response = await fetch(`/api/blocks/${editingBlockId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          [editingField]: editValue
        })
      });

      if (response.ok) {
        // Update local state
        setBlocks(blocks.map(block => 
          block.id === editingBlockId 
            ? { ...block, [editingField]: editValue }
            : block
        ));
        handleCancelEdit();
      }
    } catch (err) {
      console.error('Error updating block:', err);
    }
  };

  const handleDeleteBlock = async (blockId: string) => {
    if (!confirm('Are you sure you want to delete this block?')) return;

    try {
      const response = await fetch(`/api/blocks/${blockId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        // Remove from local state
        setBlocks(blocks.filter(block => block.id !== blockId));
      }
    } catch (err) {
      console.error('Error deleting block:', err);
    }
  };

  const handleAddBlock = async () => {
    if (!selectedPageId) return;

    try {
      const response = await fetch('/api/blocks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          page_id: selectedPageId,
          title: 'New Block',
          content: 'Click to edit content...',
          order: blocks.length
        })
      });

      if (response.ok) {
        const newBlock = await response.json();
        setBlocks([...blocks, newBlock]);
      }
    } catch (err) {
      console.error('Error creating block:', err);
    }
  };

  return (
    <div className="h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="flex-shrink-0 bg-white border-b border-slate-200 shadow-sm">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-slate-700 to-slate-900 rounded-lg" />
            <h1 className="text-xl font-semibold text-slate-900">Teacher Portal</h1>
          </div>
          
          {/* Profile Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowProfileDropdown(!showProfileDropdown)}
              className="flex items-center gap-3 px-4 py-2 rounded-lg hover:bg-slate-100 transition"
            >
              <div className="w-8 h-8 bg-slate-700 rounded-full flex items-center justify-center text-white font-bold">
                {teacherUsername ? teacherUsername.charAt(0).toUpperCase() : 'T'}
              </div>
              <span className="text-sm font-medium text-slate-900">{teacherUsername || 'Loading...'}</span>
            </button>
            
            {showProfileDropdown && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-slate-200 py-2 z-50">
                <button
                  onClick={handleSignOut}
                  className="w-full px-4 py-2 text-left text-slate-700 hover:bg-slate-100 transition flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex overflow-hidden">
        {/* Left Sidebar (1/4) */}
        <div className="w-1/4 bg-white border-r border-slate-200 p-6 overflow-y-auto">
          <div className="mb-6">
            <label className="block text-sm font-semibold text-slate-700 mb-3">
              Courses
            </label>
            
            {/* Course Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowCourseDropdown(!showCourseDropdown)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-lg text-left text-slate-600 hover:bg-slate-100 transition flex items-center justify-between"
              >
                <span className="truncate text-slate-600">
                  {selectedCourse ? selectedCourse.title : "Select course"}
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
                  {courses.map((course) => (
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
                      <div className="text-xs text-slate-500">
                        Created{" "}
                        {new Date(course.created_at).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </div>
                    </button>
                  ))}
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
                      draggable
                      onDragStart={(e) => handlePageDragStart(e, page.id)}
                      onDragOver={handlePageDragOver}
                      onDrop={(e) => handlePageDrop(e, page.id)}
                      onClick={() => handlePageSelect(page.id)}
                      className={`w-full px-4 py-3 text-left rounded-lg transition cursor-move ${
                        selectedPageId === page.id
                          ? "bg-slate-700 text-white"
                          : "bg-slate-50 text-slate-800 hover:bg-slate-100"
                      } ${draggedPageId === page.id ? "opacity-50" : ""}`}
                    >
                      <div className="font-medium text-sm truncate flex items-center gap-2">
                        <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M9 3h2v2H9V3zm4 0h2v2h-2V3zM9 7h2v2H9V7zm4 0h2v2h-2V7zm-4 4h2v2H9v-2zm4 0h2v2h-2v-2zm-4 4h2v2H9v-2zm4 0h2v2h-2v-2zm-4 4h2v2H9v-2zm4 0h2v2h-2v-2z" />
                        </svg>
                        <span className="truncate">{page.title || "Untitled"}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">No pages available</p>
              )}
            </div>
          )}
        </div>

        {/* Right Side (3/4) */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {selectedPage ? (
            <>
              {/* Page Title Header with Navigation */}
              <div className="bg-white border-b border-slate-200 p-6 shadow-sm flex items-center justify-between">
                {/* Previous Arrow */}
                <button
                  onClick={handlePreviousPage}
                  disabled={!canGoPrevious}
                  className={`p-2 rounded-lg transition ${
                    canGoPrevious
                      ? "bg-slate-700 text-white hover:bg-slate-800"
                      : "bg-slate-200 text-slate-400 cursor-not-allowed"
                  }`}
                  title="Previous page"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                
                {/* Page Title */}
                <h2 className="text-2xl font-semibold text-slate-900">
                  {selectedPage.title || "Untitled"}
                </h2>
                
                {/* Next Arrow */}
                <button
                  onClick={handleNextPage}
                  disabled={!canGoNext}
                  className={`p-2 rounded-lg transition ${
                    canGoNext
                      ? "bg-slate-700 text-white hover:bg-slate-800"
                      : "bg-slate-200 text-slate-400 cursor-not-allowed"
                  }`}
                  title="Next page"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
              
              {/* All Blocks Content */}
              <div className="flex-1 overflow-y-auto p-8">
                {loadingBlocks ? (
                  <div className="flex items-center justify-center h-32">
                    <div className="text-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-700 mx-auto mb-2"></div>
                      <p className="text-slate-600">Loading content...</p>
                    </div>
                  </div>
                ) : blocks.length > 0 ? (
                  <div className="max-w-4xl space-y-6">
                    {blocks.map((block) => (
                      <div
                        key={block.id}
                        draggable={editingBlockId !== block.id}
                        onDragStart={(e) => handleDragStart(e, block.id)}
                        onDragOver={handleDragOver}
                        onDrop={(e) => handleDrop(e, block.id)}
                        className={`bg-white rounded-lg border border-slate-200 shadow-sm p-6 transition ${
                          draggedBlockId === block.id ? "opacity-50" : ""
                        } ${editingBlockId === block.id ? "" : "cursor-move"}`}
                      >
                        {/* Block Title */}
                        <div className="mb-3 flex items-start gap-2">
                          <svg className="w-5 h-5 flex-shrink-0 text-slate-400 mt-1" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M9 3h2v2H9V3zm4 0h2v2h-2V3zM9 7h2v2H9V7zm4 0h2v2h-2V7zm-4 4h2v2H9v-2zm4 0h2v2h-2v-2zm-4 4h2v2H9v-2zm4 0h2v2h-2v-2zm-4 4h2v2H9v-2zm4 0h2v2h-2v-2z" />
                          </svg>
                          {editingBlockId === block.id && editingField === 'title' ? (
                            <div className="flex-1">
                              <input
                                type="text"
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSaveEdit();
                                  if (e.key === 'Escape') handleCancelEdit();
                                }}
                                className="w-full text-xl font-semibold text-slate-900 border-2 border-blue-500 rounded px-2 py-1 focus:outline-none"
                                autoFocus
                              />
                              <div className="flex gap-2 mt-2">
                                <button
                                  onClick={handleSaveEdit}
                                  className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
                                >
                                  Save
                                </button>
                                <button
                                  onClick={handleCancelEdit}
                                  className="px-3 py-1 bg-slate-200 text-slate-700 rounded text-sm hover:bg-slate-300"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <h3
                                onClick={() => handleStartEdit(block.id, 'title', block.title || '')}
                                className="flex-1 text-xl font-semibold text-slate-900 cursor-pointer hover:bg-slate-50 rounded px-2 py-1 -mx-2 -my-1"
                                title="Click to edit title"
                              >
                                {block.title || "Untitled"}
                              </h3>
                              <button
                                onClick={() => handleDeleteBlock(block.id)}
                                className="flex-shrink-0 p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition"
                                title="Delete block"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              </button>
                            </>
                          )}
                        </div>

                        {/* Block Content */}
                        {editingBlockId === block.id && editingField === 'content' ? (
                          <div>
                            <textarea
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') handleCancelEdit();
                              }}
                              className="w-full text-slate-700 border-2 border-blue-500 rounded px-3 py-2 focus:outline-none min-h-[200px]"
                              autoFocus
                            />
                            <div className="flex gap-2 mt-2">
                              <button
                                onClick={handleSaveEdit}
                                className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
                              >
                                Save
                              </button>
                              <button
                                onClick={handleCancelEdit}
                                className="px-3 py-1 bg-slate-200 text-slate-700 rounded text-sm hover:bg-slate-300"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div
                            onClick={() => handleStartEdit(block.id, 'content', block.content || '')}
                            className="text-slate-700 whitespace-pre-wrap cursor-pointer hover:bg-slate-50 rounded px-3 py-2 -mx-3 -my-2"
                            title="Click to edit content"
                          >
                            {block.content || "No content available"}
                          </div>
                        )}
                      </div>
                    ))}
                    
                    {/* Add Block Button */}
                    <button
                      onClick={handleAddBlock}
                      className="w-full bg-slate-100 hover:bg-slate-200 border-2 border-dashed border-slate-300 rounded-lg p-6 flex items-center justify-center gap-2 text-slate-600 hover:text-slate-800 transition"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      <span className="font-medium">Add New Block</span>
                    </button>
                  </div>
                ) : (
                  <div className="text-center text-slate-500">
                    <p className="text-lg">No content available for this page</p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center text-slate-500">
                <p className="text-lg">
                  {selectedCourse ? "Select content to view" : "Select a course to continue"}
                </p>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
