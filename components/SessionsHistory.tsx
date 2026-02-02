
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { ChevronLeft, History, Clock, Zap, ChevronRight, ArrowDownWideNarrow, ArrowUpWideNarrow, Filter, Target, ShieldAlert, Cpu, ChevronDown, Check } from 'lucide-react';
import { InterviewResult, InterviewType, InterviewPreference } from '../types';
import { useTranslation } from '../App';

interface DropdownProps {
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  icon?: React.ReactNode;
}

const CustomDropdown: React.FC<DropdownProps> = ({ value, options, onChange, icon }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedOption = options.find(opt => opt.value === value) || options[0];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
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
        <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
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
                    ? 'bg-blue-600 text-white' 
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/5'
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

interface SessionsHistoryProps {
  history: InterviewResult[];
  onBack: () => void;
  onViewResult: (result: InterviewResult) => void;
}

const SessionsHistory: React.FC<SessionsHistoryProps> = ({ history, onBack, onViewResult }) => {
  const { t } = useTranslation();
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [itemsToShow, setItemsToShow] = useState(10);
  
  // Filter states
  const [filterType, setFilterType] = useState<string>('All');
  const [filterPreference, setFilterPreference] = useState<string>('All');
  const [filterStress, setFilterStress] = useState<string>('All');

  const filteredAndSortedHistory = useMemo(() => {
    let result = [...history];

    // Apply Filters
    if (filterType !== 'All') {
      result = result.filter(h => h.config.type === filterType);
    }
    if (filterPreference !== 'All') {
      result = result.filter(h => h.config.preference === filterPreference);
    }
    if (filterStress !== 'All') {
      const isStress = filterStress === 'Stress';
      result = result.filter(h => h.config.isStressMode === isStress);
    }

    // Apply Sorting
    result.sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
    });

    return result;
  }, [history, sortOrder, filterType, filterPreference, filterStress]);

  const displayedHistory = filteredAndSortedHistory.slice(0, itemsToShow);
  const hasMore = itemsToShow < filteredAndSortedHistory.length;

  const handleLoadMore = () => {
    setItemsToShow(prev => prev + 10);
  };

  const typeOptions = [
    { value: 'All', label: t.all },
    ...Object.values(InterviewType).map(v => ({ value: v, label: v }))
  ];

  const preferenceOptions = [
    { value: 'All', label: t.all },
    ...Object.values(InterviewPreference).map(v => ({ value: v, label: v }))
  ];

  const stressOptions = [
    { value: 'All', label: t.all },
    { value: 'Normal', label: t.normalMode },
    { value: 'Stress', label: t.stressMode }
  ];

  return (
    <div className="w-full max-w-7xl mx-auto py-10 px-6 md:px-10 space-y-8 animate-in fade-in duration-500">
      <div className="space-y-6">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-sm font-bold text-gray-400 hover:text-black dark:hover:text-white transition-colors group"
        >
          <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          {t.back}
        </button>
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight dark:text-white">{t.allSessions}</h1>
            <p className="text-gray-400 text-sm font-medium mt-1 uppercase tracking-widest">{t.allSessionsSub}</p>
          </div>

          <div className="flex bg-gray-50 dark:bg-white/5 p-1 rounded-xl border border-gray-200 dark:border-white/10 shadow-sm">
            <button 
              onClick={() => setSortOrder('desc')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${sortOrder === 'desc' ? 'bg-white dark:bg-white/20 shadow-sm text-black dark:text-white' : 'text-gray-400'}`}
            >
              <ArrowDownWideNarrow className="w-3 h-3" />
              {t.newest}
            </button>
            <button 
              onClick={() => setSortOrder('asc')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${sortOrder === 'asc' ? 'bg-white dark:bg-white/20 shadow-sm text-black dark:text-white' : 'text-gray-400'}`}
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
        {displayedHistory.length > 0 ? (
          displayedHistory.map((h, index) => (
            <div 
              key={h.id} 
              className="group bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2rem] p-8 shadow-md hover:border-blue-500/50 hover:shadow-xl hover:scale-[1.01] transition-all cursor-pointer animate-in fade-in slide-in-from-bottom-4"
              style={{ animationDelay: `${(index % 10) * 50}ms` }}
              onClick={() => onViewResult(h)}
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gray-50 dark:bg-white/5 rounded-2xl flex items-center justify-center border border-gray-200 dark:border-white/10 group-hover:bg-blue-600 group-hover:border-blue-600 transition-colors shadow-sm">
                    <Zap className="w-6 h-6 text-gray-400 group-hover:text-white transition-colors" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg dark:text-white">{h.config.type} Interview</h3>
                    <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">
                      <Clock className="w-3 h-3" />
                      {new Date(h.date).toLocaleDateString(undefined, { dateStyle: 'long' })}
                      <span className="mx-1 opacity-20">•</span>
                      {new Date(h.date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-2 mb-6">
                 <span className="px-3 py-1 bg-gray-50 dark:bg-white/10 rounded-lg text-[9px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-300 border border-gray-100 dark:border-white/5">
                    {h.config.preference}
                 </span>
                 {h.config.isStressMode && (
                   <span className="px-3 py-1 bg-red-500/10 rounded-lg text-[9px] font-black uppercase tracking-widest text-red-500 border border-red-500/10">
                      Stress Mode
                   </span>
                 )}
              </div>

              <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2 leading-relaxed font-medium mb-6">
                {h.overallFeedback}
              </p>

              <div className="flex items-center justify-between pt-6 border-t border-gray-100 dark:border-white/5">
                 <div className="flex -space-x-2">
                    {Object.values(h.metrics).slice(0, 3).map((v, i) => (
                      <div key={i} className="w-6 h-6 rounded-full border-2 border-white dark:border-black bg-blue-500/20 text-blue-600 text-[8px] font-black flex items-center justify-center">
                         {v}
                      </div>
                    ))}
                 </div>
                 <div className="flex items-center gap-2 text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest group-hover:translate-x-1 transition-transform">
                    {t.viewDetails}
                    <ChevronRight className="w-4 h-4" />
                 </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full flex flex-col items-center justify-center py-40 text-gray-300 dark:text-gray-600 space-y-6">
             <div className="w-24 h-24 bg-gray-50 dark:bg-white/5 rounded-[2rem] flex items-center justify-center border-2 border-dashed border-gray-200 dark:border-white/10 opacity-50">
                <History className="w-12 h-12" />
             </div>
             <p className="font-bold text-lg italic">{t.noSessions}</p>
          </div>
        )}
      </div>

      {hasMore && (
        <div className="flex justify-center pt-8">
           <button 
             onClick={handleLoadMore}
             className="px-10 py-5 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-all shadow-xl shadow-gray-200/50 dark:shadow-none active:scale-95"
           >
             {t.loadMore}
           </button>
        </div>
      )}
    </div>
  );
};

export default SessionsHistory;
