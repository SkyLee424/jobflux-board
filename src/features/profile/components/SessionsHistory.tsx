import React, { useState, useMemo, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  History,
  Clock,
  Zap,
  ChevronRight,
  ArrowDownWideNarrow,
  ArrowUpWideNarrow,
  Filter,
  Target,
  ShieldAlert,
  Cpu,
  ChevronDown,
  Check,
  Loader2,
} from "lucide-react";
import { InterviewType, InterviewPreference } from "@shared/types";
import { useTranslation } from "@/App";
import {
  interviewService,
  InterviewHistoryItem,
} from "@features/interview/services/interview-service";

interface DropdownProps {
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  icon?: React.ReactNode;
}

const CustomDropdown: React.FC<DropdownProps> = ({
  value,
  options,
  onChange,
  icon,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedOption =
    options.find((opt) => opt.value === value) || options[0];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between gap-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 px-4 py-3 rounded-xl text-xs font-bold transition-all shadow-sm hover:border-blue-500 dark:text-white"
      >
        <span className="flex items-center gap-2 truncate">
          {icon}
          {selectedOption.label}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-gray-400 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-[#1a1a1a] border border-gray-100 dark:border-white/10 rounded-2xl shadow-2xl p-2 z-[60] animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="max-h-60 overflow-y-auto custom-scrollbar">
            {options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 text-left text-xs font-bold rounded-xl transition-all ${
                  value === opt.value
                    ? "bg-blue-600 text-white"
                    : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/5"
                }`}
              >
                {opt.label}
                {value === opt.value && <Check className="w-3.5 h-3.5" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface SessionsHistoryProps {}

const SessionsHistory: React.FC<SessionsHistoryProps> = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">(() => {
    const saved = localStorage.getItem("jobflux-sessions-sort");
    return (saved as "desc" | "asc") || "desc";
  });
  const [history, setHistory] = useState<InterviewHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const pageSize = 10;

  // Filter states - restore from localStorage
  const [filterType, setFilterType] = useState<string>(() => {
    return localStorage.getItem("jobflux-sessions-filter-type") || "All";
  });
  const [filterPreference, setFilterPreference] = useState<string>(() => {
    return localStorage.getItem("jobflux-sessions-filter-preference") || "All";
  });
  const [filterStress, setFilterStress] = useState<string>(() => {
    return localStorage.getItem("jobflux-sessions-filter-stress") || "All";
  });

  const initialized = useRef(false);

  // Load interview history with filters
  const loadHistory = async (page: number = 1) => {
    try {
      setIsLoading(true);

      // Build filter params
      const params: any = {
        page,
        size: pageSize,
      };

      // Add filters if not "All"
      if (filterType !== "All") {
        params.interview_type = filterType === "Technical" ? 1 : 2;
      }
      if (filterPreference !== "All") {
        params.interview_preference =
          filterPreference === "Balanced"
            ? 1
            : filterPreference === "Base"
              ? 2
              : 3;
      }
      if (filterStress !== "All") {
        params.is_stress_test = filterStress === "Stress";
      }

      const response = await interviewService.getInterviewHistory(params);
      setHistory(response.list || []);
      setTotalCount(response.total || 0);
      setCurrentPage(page);
    } catch (error) {
      console.error("Failed to load interview history:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Load interview history on mount
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    loadHistory(1);

    // Restore scroll position
    const savedScrollPosition = localStorage.getItem("jobflux-sessions-scroll");
    if (savedScrollPosition) {
      setTimeout(() => {
        window.scrollTo(0, parseInt(savedScrollPosition, 10));
      }, 100);
    }

    // Save scroll position before unmount
    return () => {
      localStorage.setItem(
        "jobflux-sessions-scroll",
        window.scrollY.toString(),
      );
    };
  }, []);

  // Save filter states to localStorage
  useEffect(() => {
    localStorage.setItem("jobflux-sessions-sort", sortOrder);
  }, [sortOrder]);

  useEffect(() => {
    localStorage.setItem("jobflux-sessions-filter-type", filterType);
  }, [filterType]);

  useEffect(() => {
    localStorage.setItem(
      "jobflux-sessions-filter-preference",
      filterPreference,
    );
  }, [filterPreference]);

  useEffect(() => {
    localStorage.setItem("jobflux-sessions-filter-stress", filterStress);
  }, [filterStress]);

  // Reload data when filters change
  useEffect(() => {
    if (!initialized.current) return;
    loadHistory(1);
  }, [filterType, filterPreference, filterStress]);

  // Map interview_type number to InterviewType enum
  const getInterviewType = (type: number): string => {
    return type === 1 ? "Technical" : "HR";
  };

  // Map interview_preference number to InterviewPreference enum
  const getInterviewPreference = (preference: number): string => {
    // switch (preference) {
    //   case 1:
    //     return "Balanced";
    //   case 2:
    //     return "Base";
    //   case 3:
    //     return "Project-based";
    //   default:
    //     return "Balanced";
    // }
    switch (preference) {
      case 1:
        return t.interviewPreferenceBalanced;
      case 2:
        return t.interviewPreferenceTrivia;
      case 3:
        return t.interviewPreferenceProject;
      default:
        return t.interviewPreferenceBalanced;
    }
  };

  // Display history directly from backend (already filtered)
  const displayedHistory = useMemo(() => {
    // Apply client-side sorting only
    const result = [...history];
    result.sort((a, b) => {
      const dateA = new Date(a.created_at).getTime();
      const dateB = new Date(b.created_at).getTime();
      return sortOrder === "desc" ? dateB - dateA : dateA - dateB;
    });
    return result;
  }, [history, sortOrder]);
  const totalPages = Math.ceil(totalCount / pageSize);
  const [jumpToPage, setJumpToPage] = useState("");

  const handlePageChange = async (page: number) => {
    if (page < 1 || page > totalPages || page === currentPage) return;
    await loadHistory(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleJumpToPage = () => {
    const page = parseInt(jumpToPage, 10);
    if (!isNaN(page) && page >= 1 && page <= totalPages) {
      handlePageChange(page);
      setJumpToPage("");
    }
  };

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const showPages = 5;

    if (totalPages <= showPages + 2) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);

      if (currentPage <= 3) {
        for (let i = 2; i <= showPages; i++) {
          pages.push(i);
        }
        pages.push("...");
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push("...");
        for (let i = totalPages - showPages + 1; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        pages.push("...");
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pages.push(i);
        }
        pages.push("...");
        pages.push(totalPages);
      }
    }

    return pages;
  };

  const typeOptions = [
    { value: "All", label: t.all },
    ...Object.values(InterviewType).map((v) => ({ value: v, label: v })),
  ];

  const preferenceOptions = [
    { value: "All", label: t.all },
    ...Object.values(InterviewPreference).map((v) => ({ value: v, label: v })),
  ];

  const stressOptions = [
    { value: "All", label: t.all },
    { value: "Normal", label: t.normalMode },
    { value: "Stress", label: t.stressMode },
  ];

  return (
    <div className="w-full max-w-7xl mx-auto py-10 px-6 md:px-10 space-y-8 animate-in fade-in duration-500">
      <div className="space-y-6">
        <button
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-2 text-sm font-bold text-gray-400 hover:text-black dark:hover:text-white transition-colors group"
        >
          <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          {t.back}
        </button>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight dark:text-white">
              {t.allSessions}
            </h1>
            <p className="text-gray-400 text-sm font-medium mt-1 uppercase tracking-widest">
              {t.allSessionsSub}
            </p>
          </div>

          <div className="flex bg-gray-50 dark:bg-white/5 p-1 rounded-xl border border-gray-200 dark:border-white/10 shadow-sm">
            <button
              onClick={() => setSortOrder("desc")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${sortOrder === "desc" ? "bg-white dark:bg-white/20 shadow-sm text-black dark:text-white" : "text-gray-400"}`}
            >
              <ArrowDownWideNarrow className="w-3 h-3" />
              {t.newest}
            </button>
            <button
              onClick={() => setSortOrder("asc")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${sortOrder === "asc" ? "bg-white dark:bg-white/20 shadow-sm text-black dark:text-white" : "text-gray-400"}`}
            >
              <ArrowUpWideNarrow className="w-3 h-3" />
              {t.oldest}
            </button>
          </div>
        </div>

        {/* Filters Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Type Filter */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1 flex items-center gap-1.5">
              <Cpu className="w-3 h-3" />
              {t.interviewType}
            </label>
            <CustomDropdown
              value={filterType}
              onChange={setFilterType}
              options={typeOptions}
            />
          </div>

          {/* Preference Filter */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1 flex items-center gap-1.5">
              <Target className="w-3 h-3" />
              {t.focusArea}
            </label>
            <CustomDropdown
              value={filterPreference}
              onChange={setFilterPreference}
              options={preferenceOptions}
            />
          </div>

          {/* Stress Mode Filter */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1 flex items-center gap-1.5">
              <ShieldAlert className="w-3 h-3" />
              {t.stressMode}
            </label>
            <CustomDropdown
              value={filterStress}
              onChange={setFilterStress}
              options={stressOptions}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {isLoading ? (
          <div className="col-span-full flex items-center justify-center py-40">
            <Loader2 className="w-12 h-12 animate-spin text-blue-500" />
          </div>
        ) : displayedHistory.length > 0 ? (
          displayedHistory.map((h, index) => {
            const isTerminated = h.status === 3;
            return (
              <div
                key={h.interview_id}
                className={`group bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2rem] p-8 shadow-md transition-all animate-in fade-in slide-in-from-bottom-4 h-[320px] flex flex-col ${
                  isTerminated
                    ? "opacity-60 cursor-not-allowed"
                    : "hover:border-blue-500/50 hover:shadow-xl hover:scale-[1.01] cursor-pointer"
                }`}
                style={{ animationDelay: `${(index % 10) * 50}ms` }}
                onClick={() => {
                  if (isTerminated) return;
                  // If interview is in progress (status === 1), resume it
                  if (h.status === 1) {
                    navigate(`/interview/${h.interview_id}`);
                  } else {
                    // Otherwise, view evaluation
                    navigate(`/evaluation/${h.interview_id}`);
                  }
                }}
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gray-50 dark:bg-white/5 rounded-2xl flex items-center justify-center border border-gray-200 dark:border-white/10 group-hover:bg-blue-600 group-hover:border-blue-600 transition-colors shadow-sm">
                      <Zap className="w-6 h-6 text-gray-400 group-hover:text-white transition-colors" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg dark:text-white">
                        {h.interview_type === 1
                          ? t.interviewTypeTechnical
                          : t.interviewTypeHR}
                      </h3>
                      <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">
                        <Clock className="w-3 h-3" />
                        {new Date(h.created_at).toLocaleDateString(undefined, {
                          dateStyle: "long",
                        })}
                        <span className="mx-1 opacity-20">•</span>
                        {new Date(h.created_at).toLocaleTimeString(undefined, {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 mb-6">
                  <span className="px-3 py-1 bg-blue-500/10 rounded-lg text-[9px] font-black uppercase tracking-widest text-blue-600 dark:text-blue-400 border border-blue-500/10">
                    {getInterviewPreference(h.interview_preference)}
                  </span>

                  {h.is_stress_test && (
                    <span className="px-3 py-1 bg-red-500/10 rounded-lg text-[9px] font-black uppercase tracking-widest text-red-500 border border-red-500/10">
                      {t.interviewStressMode}
                    </span>
                  )}
                  <span
                    className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border ${
                      h.status === 1
                        ? "bg-yellow-500/10 text-yellow-500 border-yellow-500/10"
                        : h.status === 2
                          ? "bg-green-500/10 text-green-500 border-green-500/10"
                          : "bg-gray-500/10 text-gray-500 border-gray-500/10"
                    }`}
                  >
                    {h.status === 1
                      ? t.interviewStatusInProgress
                      : h.status === 2
                        ? t.interviewStatusCompleted
                        : t.interviewStatusTerminated}
                  </span>
                </div>

                <div className="flex-1 mb-6 overflow-hidden">
                  <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-3 leading-relaxed font-medium">
                    {h.overall_feedback ||
                      t.noFeedbackYet ||
                      "Interview in progress or no feedback available yet."}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-6 border-t border-gray-100 dark:border-white/5 mt-auto">
                  {!isTerminated && (
                    <div className="flex items-center gap-2 text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest group-hover:translate-x-1 transition-transform">
                      {t.viewDetails}
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-full flex flex-col items-center justify-center py-40 text-gray-300 dark:text-gray-600 space-y-6">
            <div className="w-24 h-24 bg-gray-50 dark:bg-white/5 rounded-[2rem] flex items-center justify-center border-2 border-dashed border-gray-200 dark:border-white/10 opacity-50">
              <History className="w-12 h-12" />
            </div>
            <p className="font-bold text-lg italic">{t.noSessions}</p>
          </div>
        )}
      </div>

      {!isLoading && totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-6 pt-8">
          {/* Page Numbers */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="w-10 h-10 flex items-center justify-center bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-xs font-bold hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-all disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-white dark:disabled:hover:bg-white/5 disabled:hover:text-black dark:disabled:hover:text-white"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {getPageNumbers().map((page, index) => (
              <React.Fragment key={index}>
                {page === "..." ? (
                  <span className="px-3 text-gray-400 font-bold">...</span>
                ) : (
                  <button
                    onClick={() => handlePageChange(page as number)}
                    className={`w-10 h-10 flex items-center justify-center rounded-xl text-xs font-bold transition-all ${
                      currentPage === page
                        ? "bg-blue-600 text-white shadow-lg"
                        : "bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black"
                    }`}
                  >
                    {page}
                  </button>
                )}
              </React.Fragment>
            ))}

            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="w-10 h-10 flex items-center justify-center bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-xs font-bold hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-all disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-white dark:disabled:hover:bg-white/5 disabled:hover:text-black dark:disabled:hover:text-white"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Jump to Page */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">
              {t.sessionHistoryJumpTo}
            </span>
            <input
              type="number"
              min="1"
              max={totalPages}
              value={jumpToPage}
              onChange={(e) => setJumpToPage(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleJumpToPage()}
              placeholder={currentPage.toString()}
              className="w-16 h-10 px-3 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-xs font-bold text-center focus:outline-none focus:border-blue-500 dark:text-white"
            />
            <button
              onClick={handleJumpToPage}
              className="h-10 px-4 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-all active:scale-95"
            >
              {t.sessionHistoryGo}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SessionsHistory;
