import React, { useState, useMemo, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  Award,
  History,
  ChevronRight,
  Play,
  Clock,
  BarChart3,
  TrendingUp,
  ChevronDown,
  MousePointer2,
  Target,
  Zap,
  ShieldCheck,
  LayoutGrid,
  Check,
  Loader2,
} from "lucide-react";
import { EvaluationMetrics, User } from "@shared/types";
import { RADAR_KEYS } from "@shared/constants";
import { useTranslation } from "@/App";
import {
  interviewService,
  InterviewHistoryItem,
} from "@features/interview/services/interview-service";
import {
  abilityService,
  Dimension,
  Tag,
  AbilitiesResponse,
  TrendsResponse,
} from "@features/ability/services/ability-service";

interface DropdownProps {
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  className?: string;
}

const CustomDropdown: React.FC<DropdownProps> = ({
  value,
  options,
  onChange,
  className,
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
  },[]);

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between gap-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 px-5 py-2.5 rounded-xl text-xs font-bold text-gray-700 dark:text-gray-300 transition-all shadow-sm hover:border-black/50 dark:hover:border-white/50"
      >
        <span className="truncate">{selectedOption.label}</span>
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
                    ? "bg-black dark:bg-white text-white dark:text-black shadow-sm"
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

interface DashboardProps {
  user: User;
}

const Dashboard: React.FC<DashboardProps> = ({ user }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [activeMetric, setActiveMetric] = useState<string>(RADAR_KEYS[0].key);
  const [trendMetric, setTrendMetric] =
    useState<keyof EvaluationMetrics>("technicalDepth");
  const [timeRange, setTimeRange] = useState<"7d" | "30d">("7d");
  const [history, setHistory] = useState<InterviewHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Ability assessment data from API
  const [dimensions, setDimensions] = useState<Dimension[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [abilities, setAbilities] = useState<Record<number, AbilitiesResponse>>(
    {},
  );
  const[trends, setTrends] = useState<Record<number, TrendsResponse>>({});
  const [isLoadingAbilities, setIsLoadingAbilities] = useState(true);
  const [isLoadingTrends, setIsLoadingTrends] = useState(false);

  const initializedHistory = useRef(false);
  const initializedMetadata = useRef(false);

  // Load interview history on mount
  useEffect(() => {
    if (initializedHistory.current) return;
    initializedHistory.current = true;

    const loadHistory = async () => {
      try {
        setIsLoading(true);
        const response = await interviewService.getInterviewHistory({
          page: 1,
          size: 30,
        });
        setHistory(response.list ||[]);
      } catch (error) {
        console.error("Failed to load interview history:", error);
        setHistory([]);
      } finally {
        setIsLoading(false);
      }
    };
    loadHistory();
  },[]);

  // Load ability assessment data on mount
  useEffect(() => {
    if (initializedMetadata.current) return;
    initializedMetadata.current = true;

    const loadMetadata = async () => {
      try {
        setIsLoadingAbilities(true);

        const [dimensionsData, tagsData] = await Promise.all([
          abilityService.getDimensions(),
          abilityService.getTags(),
        ]);

        setDimensions(dimensionsData.dimensions || []);
        setTags(tagsData.tags ||[]);

        const abilityPromises = RADAR_KEYS.map((_, index) =>
          abilityService.getAbilities(index + 1),
        );
        const abilitiesResults = await Promise.all(abilityPromises);

        const newAbilities: Record<number, AbilitiesResponse> = {};
        abilitiesResults.forEach((data, index) => {
          newAbilities[index + 1] = data;
        });
        setAbilities(newAbilities);

        const firstDimensionId = 1;
        const trendData = await abilityService.getAbilityTrends(
          firstDimensionId,
          "7d",
        );
        setTrends({ [firstDimensionId]: trendData });
      } catch (error) {
        console.error("Failed to load ability metadata:", error);
      } finally {
        setIsLoadingAbilities(false);
      }
    };
    loadMetadata();
  },[]);

  // Lazy load trends
  useEffect(() => {
    const dimensionIndex = RADAR_KEYS.findIndex((rk) => rk.key === trendMetric);
    if (dimensionIndex === -1) return;

    const dimensionId = dimensionIndex + 1;

    const loadTrendForDimension = async () => {
      try {
        setIsLoadingTrends(true);
        const trendData = await abilityService.getAbilityTrends(
          dimensionId,
          timeRange,
        );
        setTrends((prev) => ({ ...prev, [dimensionId]: trendData }));
      } catch (error) {
        console.error(
          `Failed to load trend for dimension ${dimensionId}:`,
          error,
        );
      } finally {
        setIsLoadingTrends(false);
      }
    };

    loadTrendForDimension();
  }, [trendMetric, timeRange]);

  const aggregate = useMemo(() => {
    const metrics: any = { details: {} };

    RADAR_KEYS.forEach((rk) => {
      metrics[rk.key] = 0;
    });

    RADAR_KEYS.forEach((rk, index) => {
      const dimensionId = index + 1;
      const abilityData = abilities[dimensionId];

      if (abilityData) {
        metrics[rk.key] = abilityData.weighted_score;
        (abilityData.abilities || []).forEach((ability) => {
          const tag = (tags ||[]).find((t) => t.id === ability.tag_id);
          if (tag) {
            const tagIndexInDimension = (tags ||[])
              .filter((t) => t.dimension_id === dimensionId)
              .findIndex((t) => t.id === ability.tag_id);

            if (
              tagIndexInDimension >= 0 &&
              tagIndexInDimension < rk.subMetrics.length
            ) {
              const subMetricKey = rk.subMetrics[tagIndexInDimension];
              metrics.details[subMetricKey] = ability.current_score;
            }
          }
        });
      }
    });

    return metrics as EvaluationMetrics;
  }, [abilities, tags]);

  const activeRadarData = useMemo(() => {
    const activeObj = RADAR_KEYS.find((k) => k.key === activeMetric);
    if (!activeObj) return[];

    return activeObj.subMetrics.map((subKey) => ({
      subject: t[subKey as keyof typeof t] || subKey,
      A: aggregate.details[subKey] || 0,
      fullMark: 100,
    }));
  }, [activeMetric, aggregate, t]);

  const getGrade = (score: number) => {
    if (score >= 90) return "S";
    if (score >= 75) return "A";
    if (score >= 60) return "B";
    if (score >= 45) return "C";
    return "D";
  };

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case "S":
        return "text-indigo-500";
      case "A":
        return "text-green-500";
      case "B":
        return "text-gray-600 dark:text-gray-300";
      case "C":
        return "text-yellow-500";
      default:
        return "text-gray-400";
    }
  };

  const trendData = useMemo(() => {
    const dimensionIndex = RADAR_KEYS.findIndex((rk) => rk.key === trendMetric);
    if (dimensionIndex === -1) return [];

    const dimensionId = dimensionIndex + 1;
    const trendResponse = trends[dimensionId];

    if (!trendResponse || !trendResponse.labels || !trendResponse.scores) {
      return[];
    }

    return (trendResponse.labels ||[]).map((label, index) => {
      const score = (trendResponse.scores || [])[index] || 0;
      const grade = getGrade(score);
      const gradeValue =
        grade === "S"
          ? 5
          : grade === "A"
            ? 4
            : grade === "B"
              ? 3
              : grade === "C"
                ? 2
                : 1;

      return {
        date: new Date(label).toLocaleDateString([], {
          month: "short",
          day: "numeric",
        }),
        value: gradeValue,
        grade: grade,
        originalScore: score,
      };
    });
  }, [trends, trendMetric]);

  const lowestMetric = useMemo(() => {
    return RADAR_KEYS.reduce((prev, curr) => {
      const prevScore = aggregate[
        prev.key as keyof EvaluationMetrics
      ] as number;
      const currScore = aggregate[
        curr.key as keyof EvaluationMetrics
      ] as number;
      return currScore < prevScore ? curr : prev;
    });
  }, [aggregate]);

  const trendOptions = RADAR_KEYS.map((rk) => ({
    value: rk.key,
    label: t[rk.key as keyof typeof t] || rk.label,
  }));

  const completedInterviewsCount = useMemo(() => {
    return history.filter((h) => h.status === 2).length;
  }, [history]);

  return (
    <div className="w-full max-w-7xl mx-auto py-10 px-6 md:px-10 space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight dark:text-white">
            {t.welcomeBack}, {user.username}
          </h1>
          <p className="text-gray-400 text-sm font-medium mt-1 uppercase tracking-widest">
            {t.yourDashboard}
          </p>
        </div>
        <button
          onClick={() => navigate("/setup")}
          className="bg-black dark:bg-white text-white dark:text-black px-8 py-4 rounded-2xl font-bold flex items-center gap-3 hover:scale-105 active:scale-95 transition-all shadow-xl hover:shadow-black/10 dark:hover:shadow-white/10"
        >
          <Play className="w-4 h-4 fill-current" />
          {t.startNew || "开始面试"}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* ROW 1: Left 8 cols, Right 4 cols */}
        <div className="lg:col-span-8 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-8 md:p-10 shadow-md relative group transition-all flex flex-col">
          <div className="flex justify-between items-center mb-10">
            <h3 className="text-xl font-bold dark:text-white flex items-center gap-3">
              <div className="w-1.5 h-6 bg-black dark:bg-white rounded-full shadow-[0_0_10px_rgba(0,0,0,0.3)] dark:shadow-[0_0_10px_rgba(255,255,255,0.3)]"></div>
              {t.competencyProfile}
            </h3>
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-gray-400 uppercase tracking-widest bg-gray-50 dark:bg-white/5 px-3 py-1 rounded-full border border-gray-200 dark:border-white/5">
              <MousePointer2 className="w-3 h-3" />
              {t.exploreDimensions}
            </div>
          </div>

          <div className="flex flex-col xl:flex-row items-center gap-8 flex-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1 w-full">
              {RADAR_KEYS.map((rk, idx) => {
                const score = aggregate[
                  rk.key as keyof EvaluationMetrics
                ] as number;
                const grade = getGrade(score);
                const isActive = activeMetric === rk.key;
                return (
                  <button
                    key={rk.key}
                    onClick={() => setActiveMetric(rk.key)}
                    className={`p-5 rounded-2xl border transition-all flex items-center justify-between group text-left ${idx === 0 ? "sm:col-span-2" : ""} ${
                      isActive
                        ? "bg-black dark:bg-white border-black dark:border-white shadow-xl shadow-black/20 dark:shadow-white/20 scale-[1.02]"
                        : "bg-gray-50/50 dark:bg-black/20 border-gray-200 dark:border-white/5 hover:border-black/50 dark:hover:border-white/50 hover:bg-white dark:hover:bg-white/10 shadow-sm"
                    }`}
                  >
                    <span
                      className={`text-sm font-bold transition-colors ${isActive ? "text-white dark:text-black" : "text-gray-500 dark:text-gray-400 group-hover:text-black dark:group-hover:text-white"}`}
                    >
                      {t[rk.key as keyof typeof t] || rk.label}
                    </span>
                    <span
                      className={`text-2xl font-black italic tracking-tighter ${isActive ? "text-white dark:text-black" : getGradeColor(grade)}`}
                    >
                      {grade}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="w-full xl:w-80 h-80 relative flex items-center justify-center text-black dark:text-white">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart
                  cx="50%"
                  cy="50%"
                  outerRadius="70%"
                  data={activeRadarData}
                  margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
                >
                  <PolarGrid stroke="#e5e7eb" className="dark:opacity-10" />
                  <PolarAngleAxis
                    dataKey="subject"
                    tick={(props) => {
                      const { x, y, payload } = props;
                      return (
                        <text
                          x={x}
                          y={y}
                          fill="#94a3b8"
                          fontSize={9}
                          fontWeight={700}
                          textAnchor="middle"
                          dy={4}
                          className="uppercase tracking-tighter"
                        >
                          {payload.value}
                        </text>
                      );
                    }}
                  />
                  <PolarRadiusAxis
                    angle={30}
                    domain={[0, 100]}
                    tick={false}
                    axisLine={false}
                  />
                  <Radar
                    name="Sub-Metric"
                    dataKey="A"
                    stroke="currentColor"
                    fill="currentColor"
                    fillOpacity={0.15}
                    strokeWidth={3}
                    animationDuration={600}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-8 md:p-10 shadow-md relative overflow-hidden group transition-all flex flex-col justify-center">
          <div className="absolute top-0 right-0 p-12 opacity-[0.03] dark:opacity-5 transform translate-x-10 -translate-y-10 group-hover:translate-x-0 group-hover:translate-y-0 transition-transform duration-1000">
            <ShieldCheck className="w-80 h-80 text-black dark:text-white" />
          </div>

          <div className="relative z-10 space-y-12 flex flex-col justify-center h-full">
            <div className="flex flex-col items-center text-center">
              <div className="w-20 h-20 rounded-full bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 flex items-center justify-center mb-6 shadow-sm">
                <Award className="w-10 h-10 text-black dark:text-white" />
              </div>
              <h3 className="text-9xl font-black mb-2 tracking-tighter tabular-nums drop-shadow-sm dark:text-white">
                {completedInterviewsCount}
              </h3>
              <p className="text-gray-500 dark:text-gray-400 text-xs font-black tracking-[0.2em] uppercase">
                {t.interviewsCompleted}
              </p>
            </div>

            <div className="space-y-6 bg-gray-50 dark:bg-white/5 backdrop-blur-xl rounded-3xl p-8 border border-gray-100 dark:border-white/5">
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Target className="w-4 h-4 text-green-500" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">
                    {t.recommendedFocus}
                  </span>
                </div>
                <p className="text-sm font-bold dark:text-white">
                  {t[lowestMetric.key as keyof typeof t] || lowestMetric.label}
                </p>
                <div className="h-1.5 w-full bg-gray-200 dark:bg-white/10 rounded-full mt-3 overflow-hidden">
                  <div
                    className="h-full bg-black dark:bg-white transition-all duration-1000"
                    style={{
                      width: `${((aggregate[lowestMetric.key as keyof EvaluationMetrics] as number) / 100) * 100}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ROW 2: Spanning full width to eliminate negative space fragment */}
        <div className="lg:col-span-12 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-8 md:p-10 shadow-md transition-all flex flex-col">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-10 gap-4">
            <h3 className="text-xl font-bold dark:text-white flex items-center gap-3">
              <div className="w-1.5 h-6 bg-black dark:bg-white rounded-full shadow-[0_0_10px_rgba(0,0,0,0.3)] dark:shadow-[0_0_10px_rgba(255,255,255,0.3)]"></div>
              {t.performanceTrend}
            </h3>

            {history.length > 0 && (
              <div className="flex items-center gap-3">
                <CustomDropdown
                  value={trendMetric}
                  onChange={(val) =>
                    setTrendMetric(val as keyof EvaluationMetrics)
                  }
                  options={trendOptions}
                  className="w-48"
                />

                <div className="flex bg-gray-100 dark:bg-white/5 p-1 rounded-xl border border-gray-200 dark:border-white/10 shadow-sm">
                  <button
                    onClick={() => setTimeRange("7d")}
                    className={`px-5 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${timeRange === "7d" ? "bg-black dark:bg-white shadow-sm text-white dark:text-black border border-transparent" : "text-gray-500 hover:text-black dark:hover:text-white"}`}
                  >
                    {t.last7Days}
                  </button>
                  <button
                    onClick={() => setTimeRange("30d")}
                    className={`px-5 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${timeRange === "30d" ? "bg-black dark:bg-white shadow-sm text-white dark:text-black border border-transparent" : "text-gray-500 hover:text-black dark:hover:text-white"}`}
                  >
                    {t.last30Days}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="h-[300px] w-full text-black dark:text-white">
            {history.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center gap-5">
                <div className="w-24 h-24 rounded-full bg-gray-50 dark:bg-white/5 flex items-center justify-center border border-gray-100 dark:border-white/10 shadow-sm relative">
                  <TrendingUp className="w-10 h-10 text-gray-400 dark:text-gray-500" />
                  <div className="absolute top-0 right-0 w-6 h-6 bg-white dark:bg-[#1a1a1a] rounded-full flex items-center justify-center border border-gray-200 dark:border-white/10 shadow-sm">
                    <MousePointer2 className="w-3 h-3 text-black dark:text-white" />
                  </div>
                </div>
                <div className="text-center space-y-1">
                  <p className="font-bold text-gray-900 dark:text-white text-sm">
                    暂无成长数据
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    完成第一次面试，开启你的能力追踪与成长之旅
                  </p>
                </div>
                <button
                  onClick={() => navigate("/setup")}
                  className="mt-2 px-6 py-2.5 bg-black dark:bg-white text-white dark:text-black rounded-xl text-xs font-bold shadow-md hover:scale-105 active:scale-95 transition-all"
                >
                  {t.startNew || "开始面试"}
                </button>
              </div>
            ) : isLoadingAbilities || isLoadingTrends ? (
              <div className="h-full flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-black dark:text-white" />
              </div>
            ) : trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ left: -20, right: 10 }}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor="currentColor"
                        stopOpacity={0.15}
                      />
                      <stop
                        offset="95%"
                        stopColor="currentColor"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e2e8f0"
                    className="dark:opacity-5"
                  />
                  <XAxis
                    dataKey="date"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "#94a3b8", fontWeight: 600 }}
                    dy={15}
                  />
                  <YAxis
                    hide={true}
                    domain={[1, 5]}
                    ticks={[1, 2, 3, 4, 5]}
                    tickFormatter={(value) => {
                      const gradeMap = {
                        1: "D",
                        2: "C",
                        3: "B",
                        4: "A",
                        5: "S",
                      };
                      return gradeMap[value as keyof typeof gradeMap] || "";
                    }}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: "#94a3b8", fontWeight: 700 }}
                    width={30}
                  />
                  <Tooltip
                    cursor={{ stroke: "currentColor", strokeWidth: 1 }}
                    contentStyle={{
                      borderRadius: "16px",
                      border: "none",
                      backgroundColor: "#000",
                      color: "#fff",
                      fontSize: "11px",
                      padding: "12px 16px",
                      boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.3)",
                    }}
                    formatter={(value: any, name: any, props: any) => {
                      const grade = props.payload?.grade || "D";
                      return[`${grade}`, t.abilityLevel || "能力等级"];
                    }}
                    labelFormatter={(label) => `${label}`}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="currentColor"
                    strokeWidth={4}
                    fillOpacity={1}
                    fill="url(#colorValue)"
                    animationDuration={1500}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-gray-400 text-sm gap-4">
                <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-white/5 flex items-center justify-center border border-gray-200">
                  <TrendingUp className="w-8 h-8 opacity-20" />
                </div>
                <p className="italic font-medium">{t.noSessions}</p>
              </div>
            )}
          </div>
        </div>

        {/* ROW 3: Left 8 cols, Right 4 cols */}
        <div className="lg:col-span-8 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-8 md:p-10 shadow-md transition-all flex flex-col">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl font-bold dark:text-white flex items-center gap-3">
              <div className="w-1.5 h-6 bg-black dark:bg-white rounded-full shadow-[0_0_10px_rgba(0,0,0,0.3)] dark:shadow-[0_0_10px_rgba(255,255,255,0.3)]"></div>
              {t.recentSessions}
            </h3>
            {history?.length > 0 && (
              <button
                onClick={() => navigate("/sessions")}
                className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-black dark:text-white hover:opacity-70 transition-opacity bg-gray-100 dark:bg-white/10 px-4 py-2 rounded-xl"
              >
                <LayoutGrid className="w-3 h-3" />
                {t.viewAll}
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
            {isLoading ? (
              <div className="col-span-full flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-black dark:text-white" />
              </div>
            ) : history?.length > 0 ? (
              (history ||[]).slice(0, 4).map((h) => {
                const isTerminated = h.status === 3;
                return (
                  <div
                    key={h.interview_id}
                    className={`flex items-center justify-between p-6 rounded-2xl bg-gray-50/50 dark:bg-black/20 border border-gray-200 dark:border-white/5 transition-all shadow-sm ${
                      isTerminated
                        ? "opacity-60 cursor-not-allowed"
                        : "hover:border-black/50 dark:hover:border-white/50 hover:bg-white dark:hover:bg-white/5 cursor-pointer group active:scale-[0.98]"
                    }`}
                    onClick={() => {
                      if (isTerminated) return;
                      if (h.status === 1) {
                        navigate(`/interview/${h.interview_id}`);
                      } else {
                        navigate(`/evaluation/${h.interview_id}`);
                      }
                    }}
                  >
                    <div className="flex items-center gap-5">
                      <div
                        className={`w-12 h-12 rounded-xl bg-white dark:bg-white/5 border border-gray-100 dark:border-white/10 flex items-center justify-center shadow-sm transition-colors ${
                          !isTerminated &&
                          "group-hover:bg-black dark:group-hover:bg-white group-hover:text-white dark:group-hover:text-black group-hover:border-black dark:group-hover:border-white"
                        }`}
                      >
                        <Zap
                          className={`w-5 h-5 ${!isTerminated && "opacity-40 group-hover:opacity-100"}`}
                        />
                      </div>
                      <div>
                        <div className="font-bold text-sm dark:text-white flex items-center gap-2">
                          {h.interview_type === 1
                            ? t.interviewTypeTechnical
                            : t.interviewTypeHR}
                          <span
                            className={`px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-widest ${
                              h.status === 1
                                ? "bg-yellow-500/10 text-yellow-500"
                                : h.status === 2
                                  ? "bg-green-500/10 text-green-500"
                                  : "bg-gray-500/10 text-gray-500"
                            }`}
                          >
                            {h.status === 1
                              ? t.interviewStatusInProgress
                              : h.status === 2
                                ? t.interviewStatusCompleted
                                : t.interviewStatusTerminated}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1.5">
                          <Clock className="w-3 h-3" />
                          {new Date(h.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    {!isTerminated && (
                      <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-black dark:group-hover:text-white group-hover:translate-x-1 transition-all" />
                    )}
                  </div>
                );
              })
            ) : (
              <div className="col-span-full text-center py-16 opacity-30 italic text-sm">
                {t.noSessions}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-8 md:p-10 shadow-md transition-all flex flex-col justify-center">
          <div className="flex items-center gap-2 mb-8">
            <Target className="w-4 h-4 text-black dark:text-white" />
            <h4 className="text-sm font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400">
              {t.interviewTips}
            </h4>
          </div>
          <div className="space-y-6 flex-1 flex flex-col justify-center">
            {[
              { icon: Zap, text: t.tip1 },
              { icon: ShieldCheck, text: t.tip2 },
              { icon: BarChart3, text: t.tip3 },
            ].map((tip, i) => (
              <div key={i} className="flex items-start gap-4 group">
                <div className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform group-hover:bg-black dark:group-hover:bg-white group-hover:border-black dark:group-hover:border-white">
                  <tip.icon className="w-5 h-5 text-black dark:text-white group-hover:text-white dark:group-hover:text-black transition-colors" />
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-medium leading-relaxed pt-1.5">
                  {tip.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;