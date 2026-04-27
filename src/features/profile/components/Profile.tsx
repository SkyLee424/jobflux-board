import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  User,
  Mail,
  FileText,
  Upload,
  CheckCircle2,
  AlertCircle,
  Eye,
  RefreshCw,
  Terminal,
  FileCode,
  Download,
  Info,
  Briefcase,
  Code2,
  GraduationCap,
  Loader2,
  X,
  FileUp,
} from "lucide-react";
import { useTranslation } from "@/App";
import { User as UserType, InterviewConfig } from "@shared/types";
import { fileService } from "@shared/services/file-service";
import {
  resumeService,
  ResumeStatus,
  type ResumeData,
  type ParsedResumeContent,
} from "@features/resume/services/resume-service";
import { authService } from "@features/auth/services/auth-service";

interface ProfileProps {
  user: UserType;
  config: InterviewConfig;
  onUpdateUser: (user: UserType) => void;
  onUpdateResume: (
    resumeText: string,
    fileMeta?: Partial<InterviewConfig>,
  ) => void;
  onBack: () => void;
}

const Profile: React.FC<ProfileProps> = ({
  user,
  config,
  onUpdateUser,
  onUpdateResume,
  onBack,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [userInfo, setUserInfo] = useState({
    username: user.username,
    email: user.email,
  });
  const [resumeData, setResumeData] = useState<ResumeData | null>(null);
  const [parsedContent, setParsedContent] =
    useState<ParsedResumeContent | null>(null);
  const [resumeFileName, setResumeFileName] = useState(
    config.resumeFileName || "",
  );
  const [resumeFileType, setResumeFileType] = useState(
    config.resumeFileType || "",
  );
  const [resumeFileData, setResumeFileData] = useState(
    config.resumeFileData || "",
  );
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [parseStatus, setParseStatus] = useState<
    "idle" | "parsing" | "success" | "error"
  >("idle");
  const [parseError, setParseError] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(
    !!config.resumeFileData || !!config.resumeText,
  );
  const [activeTab, setActiveTab] = useState<"preview" | "parsed">("preview");
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">(
    "idle",
  );
  const [error, setError] = useState<string | null>(null);

  const initialized = useRef(false);
  const hasResume = !!(resumeFileData || resumeData);

  // Load existing resume data on mount
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const loadResumeData = async () => {
      try {
        const data = await resumeService.getResume();
        setResumeData(data);

        // Parse resume JSON content
        if (data.resume_json) {
          const content = resumeService.parseResumeJson(data.resume_json);
          setParsedContent(content);
        }

        // Load resume file for preview if available
        if (data.resume_file_id) {
          try {
            const metadata = await fileService.getFileMetadata(data.resume_file_id);
            setResumeFileName(metadata.file_name);
            setResumeFileType(metadata.content_type);
            const downloadResponse = await fileService.getDownloadURL(data.resume_file_id);
            const response = await fetch(downloadResponse.download_url);
            if (response.ok) {
              const blob = await response.blob();
              const reader = new FileReader();
              reader.onload = () => {
                const base64 = (reader.result as string).split(",")[1];
                setResumeFileData(base64);
                setShowPreview(true);
              };
              reader.readAsDataURL(blob);
            }
          } catch (fileErr) {
            console.error("Failed to load resume file:", fileErr);
          }
        }

        if (data.status === ResumeStatus.PARSING) {
          setParseStatus("parsing");
          setIsParsing(true);
          pollResumeStatus();
        } else if (data.status === ResumeStatus.SUCCESS) {
          setParseStatus("success");
        } else if (data.status === ResumeStatus.FAILED) {
          setParseStatus("error");
          setParseError("解析失败，请重新上传");
        }
      } catch (err) {
        console.error("Load failed:", err);
      }
    };
    loadResumeData();
  }, []);

  const pollResumeStatus = async () => {
    try {
      const data = await resumeService.pollResumeStatus({
        maxAttempts: 30,
        interval: 2000,
        onProgress: (attempt, status) => {
          if (status === ResumeStatus.PARSING) setParseStatus("parsing");
        },
      });
      setResumeData(data);
      setParseStatus("success");
      setIsParsing(false);
      if (data.resume_json) {
        const content = resumeService.parseResumeJson(data.resume_json);
        setParsedContent(content);
        onUpdateResume(formatResumeText(content), {
          resumeId: data.resume_id,
          resumeFileName,
          resumeFileType,
          resumeFileData,
          resumeFileId: data.resume_file_id,
        });
      }
    } catch (err) {
      setParseStatus("error");
      setIsParsing(false);
    }
  };

  const handleRetryParsing = async () => {
    if (!resumeData?.resume_file_id) return;
    setIsParsing(true);
    setParseStatus("parsing");
    try {
      await resumeService.parseResume(parseInt(resumeData.resume_file_id, 10));
      await pollResumeStatus();
    } catch {
      setParseStatus("error");
      setIsParsing(false);
    }
  };

  const formatResumeText = (content: ParsedResumeContent): string => {
    const sections: string[] = [];
    if (content.skills?.length) sections.push("技能:\n" + content.skills.join("\n"));
    if (content.projects?.length) sections.push("项目经验:\n" + content.projects.join("\n\n"));
    if (content.educations?.length) sections.push("教育背景:\n" + content.educations.join("\n"));
    if (content.work_experience?.length) sections.push("工作经验:\n" + content.work_experience.join("\n\n"));
    return sections.join("\n\n");
  };

  const scrollToSection = (sectionId: string) => {
    setShowPreview(true);
    setActiveTab("parsed");
    setTimeout(() => {
      const element = document.getElementById(`section-${sectionId}`);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
        element.classList.add("bg-gray-100", "dark:bg-white/10");
        setTimeout(() => element.classList.remove("bg-gray-100", "dark:bg-white/10"), 1500);
      }
    }, 150);
  };

  const handleSaveInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveStatus("saving");
    try {
      await authService.updateProfile(userInfo);
      onUpdateUser({ ...user, ...userInfo });
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 2000);
    } catch (err) {
      setError("保存失败");
      setSaveStatus("idle");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    setUploadProgress(0);
    try {
      const result = await fileService.uploadWithProgress(1, file, (p) => setUploadProgress(Math.round(p)));
      const reader = new FileReader();
      reader.onload = () => setResumeFileData((reader.result as string).split(",")[1]);
      reader.readAsDataURL(file);

      setResumeFileName(file.name);
      setResumeFileType(file.type || "application/pdf");
      setIsUploading(false);
      setParseStatus("parsing");
      setIsParsing(true);
      await resumeService.parseResume(parseInt(result.file_id.toString(), 10));
      await pollResumeStatus();
    } catch {
      setError("上传失败");
      setIsUploading(false);
    }
  };

  const handleDownload = async () => {
    if (!resumeFileName) return;
    try {
      if (resumeData?.resume_file_id) {
        const dl = await fileService.getDownloadURL(resumeData.resume_file_id);
        window.open(dl.download_url);
      } else if (resumeFileData) {
        const link = document.createElement("a");
        link.href = `data:${resumeFileType};base64,${resumeFileData}`;
        link.download = resumeFileName;
        link.click();
      }
    } catch {
      setError("下载失败");
    }
  };

  const isPDF = resumeFileType.includes("pdf");

  return (
    <div className="w-full max-w-7xl mx-auto py-10 px-6 md:px-10 space-y-8 animate-in fade-in duration-500">
      {/* 顶部导航 */}
      <div className="space-y-6">
        <button
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-2 text-sm font-bold text-gray-400 hover:text-black dark:hover:text-white transition-colors group"
        >
          <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          {t.back}
        </button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight dark:text-white">{t.userProfile}</h1>
          <p className="text-gray-400 text-sm font-medium mt-1 uppercase tracking-widest">{t.profileSub}</p>
        </div>
      </div>

      {/* 栅格容器 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
        
        {/* 卡片 1: 账户设置 (左上) */}
        <div className="lg:col-span-1 h-full">
          <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-8 shadow-md h-full flex flex-col">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 bg-blue-500/10 rounded-xl flex items-center justify-center">
                <User className="w-5 h-5 text-blue-500" />
              </div>
              <h3 className="text-xl font-bold dark:text-white">{t.accountSettings}</h3>
            </div>

            <form onSubmit={handleSaveInfo} className="space-y-6 flex-1 flex flex-col">
              <div className="space-y-4 flex-1">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">{t.username}</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={userInfo.username}
                      onChange={(e) => setUserInfo({ ...userInfo, username: e.target.value })}
                      className="w-full pl-12 pr-4 py-3 rounded-xl bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 focus:border-blue-500 outline-none text-sm dark:text-white"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">{t.email}</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="email"
                      value={userInfo.email}
                      onChange={(e) => setUserInfo({ ...userInfo, email: e.target.value })}
                      className="w-full pl-12 pr-4 py-3 rounded-xl bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 focus:border-blue-500 outline-none text-sm dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={saveStatus !== "idle"}
                className="w-full bg-black dark:bg-white text-white dark:text-black py-4 rounded-2xl font-bold text-sm hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl mt-8"
              >
                {saveStatus === "saving" ? "保存中..." : saveStatus === "saved" ? "已保存!" : t.saveChanges}
              </button>
            </form>
          </div>
        </div>

        {/* 卡片 2: 简历管理 (右上) - 默认显示上传界面 */}
        <div className="lg:col-span-2 h-full">
          <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-8 md:p-10 shadow-md h-full flex flex-col">
            <div className="flex justify-between items-center mb-8">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-500/10 rounded-xl flex items-center justify-center">
                  <FileCode className="w-5 h-5 text-purple-500" />
                </div>
                <h3 className="text-xl font-bold dark:text-white">
                  {t.resumeManagement}
                </h3>
              </div>
              {hasResume && !showPreview && (
                <button onClick={() => setShowPreview(true)} className="text-xs font-bold text-blue-500 flex items-center gap-1">
                  <Eye className="w-4 h-4" /> 
                  {t.preview}
                </button>
              )}
            </div>

            <div className="flex-1 flex flex-col">
              <div
                onClick={() => fileInputRef.current?.click()}
                className={`relative border-2 border-dashed rounded-[2.5rem] flex-1 flex flex-col items-center justify-center text-center transition-all cursor-pointer group hover:border-blue-500 hover:bg-blue-50/10 dark:hover:bg-blue-500/5 ${
                  isUploading ? "opacity-50 pointer-events-none" : "border-gray-300 dark:border-white/10 bg-gray-50/50 dark:bg-black/20"
                } p-10`}
              >
                <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".pdf,.docx" className="hidden" />
                
                {isUploading ? (
                  <div className="space-y-4">
                    <Loader2 className="w-12 h-12 text-blue-500 animate-spin mx-auto" />
                    <p className="font-bold dark:text-white">{uploadProgress}% 上传中...</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="w-20 h-20 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-3xl flex items-center justify-center mx-auto group-hover:scale-110 group-hover:bg-blue-500 group-hover:border-blue-500 transition-all shadow-sm">
                      <Upload className="w-10 h-10 text-gray-400 group-hover:text-white" />
                    </div>
                    <div>
                      <p className="text-lg font-bold dark:text-white group-hover:text-blue-500 transition-colors">
                        {t.resumeUpload}
                      </p>
                      <p className="text-sm text-gray-400 font-medium mt-1">
                      {t.dropHere}
                    </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 卡片 3: 简历状态 (左下) */}
        <div className="lg:col-span-1">
          <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-8 shadow-md">
            <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-4">{t.resumeStatus}</h4>
            <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/5">
              <div className="flex items-center gap-3 overflow-hidden">
                <FileText className="w-5 h-5 text-gray-400 flex-shrink-0" />
                <span className="text-sm font-bold dark:text-white truncate">{resumeFileName || "未上传"}</span>
              </div>
              <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase ${
                parseStatus === "success" ? "bg-green-100 text-green-600" : 
                parseStatus === "parsing" ? "bg-blue-100 text-blue-600" : "bg-gray-100 text-gray-400"
              }`}>
                {parseStatus === "parsing" && <Loader2 className="w-3 h-3 animate-spin" />}
                {parseStatus === "success" ? "已激活" : parseStatus === "parsing" ? "解析中" : "待处理"}
              </div>
            </div>

            {parseStatus === "success" && parsedContent && (
              <div className="mt-6 pt-6 border-t border-gray-100 dark:border-white/10 space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "work", icon: Briefcase, label: "工作", count: parsedContent.work_experience?.length, color: "blue" },
                    { id: "projects", icon: Code2, label: "项目", count: parsedContent.projects?.length, color: "purple" },
                    { id: "education", icon: GraduationCap, label: "教育", count: parsedContent.educations?.length, color: "orange" },
                  ].map((s) => (
                    <div
                      key={s.id}
                      onClick={() => s.count && scrollToSection(s.id)}
                      className={`p-3 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                        s.count ? `cursor-pointer hover:shadow-sm bg-${s.color}-50 dark:bg-${s.color}-900/20 border-${s.color}-200` : "opacity-40"
                      }`}
                    >
                      <s.icon className={`w-3 h-3 text-${s.color}-500`} />
                      <span className="text-[8px] font-bold">{s.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 卡片 4: 简历内容预览 (右下) */}
        <div className="lg:col-span-2">
          {showPreview && (resumeFileData || parsedContent) ? (
            <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-8 md:p-10 shadow-md transition-all">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                <h3 className="text-xl font-bold dark:text-white flex items-center gap-3">
                  <div className="w-1.5 h-6 bg-green-500 rounded-full shadow-[0_0_10px_rgba(34,197,94,0.5)]"></div>
                  {t.resumePreview}
                </h3>
                <div className="flex items-center gap-3">
                  {resumeFileData && (
                    <button onClick={handleDownload} className="p-2.5 rounded-xl bg-gray-50 dark:bg-white/5 text-gray-500 hover:bg-black hover:text-white transition-all">
                      <Download className="w-4 h-4" />
                    </button>
                  )}
                  <button onClick={() => setShowPreview(false)} className="p-2.5 rounded-xl bg-gray-50 dark:bg-white/5 text-gray-500 hover:bg-red-500 hover:text-white transition-all">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex space-x-6 border-b border-gray-200 dark:border-white/10 mb-8">
                {["preview", "parsed"].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab as any)}
                    className={`pb-4 text-sm font-bold border-b-2 transition-all ${
                      activeTab === tab ? "border-blue-500 text-blue-600" : "border-transparent text-gray-400"
                    }`}
                  >
                    {tab === "preview" ? "原始文件" : "解析内容"}
                  </button>
                ))}
              </div>

              <div className="min-h-[400px]">
                {activeTab === "preview" ? (
                  isPDF ? (
                    <iframe src={`data:application/pdf;base64,${resumeFileData}#toolbar=0`} className="w-full h-[600px] rounded-2xl border" />
                  ) : (
                    <div className="py-20 text-center text-gray-400">DOCX 暂不支持直接预览，请查看解析内容</div>
                  )
                ) : (
                  <div className="space-y-8 max-h-[600px] overflow-y-auto pr-4 custom-scrollbar">
                    {parsedContent ? (
                      <>
                        {[
                          { id: "skills", title: "技能", data: parsedContent.skills, color: "blue" },
                          { id: "projects", title: "项目经验", data: parsedContent.projects, color: "purple" },
                          { id: "education", title: "教育背景", data: parsedContent.educations, color: "orange" },
                          { id: "work", title: "工作经验", data: parsedContent.work_experience, color: "green" },
                        ].map((section) => section.data && section.data.length > 0 && (
                          <div key={section.id} id={`section-${section.id}`} className="space-y-3 p-4 rounded-2xl border border-transparent transition-all">
                            <h5 className={`text-sm font-bold text-${section.color}-600 flex items-center gap-2`}>
                              <div className={`w-1 h-4 bg-${section.color}-500 rounded-full`}></div>
                              {section.title}
                            </h5>
                            <div className="pl-4 space-y-2">
                              {section.data.map((item, i) => (
                                <p key={i} className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                                  {section.id === 'skills' || section.id === 'education' ? `• ${item}` : item}
                                </p>
                              ))}
                            </div>
                          </div>
                        ))}
                      </>
                    ) : (
                      <p className="text-center py-20 text-gray-400">暂无解析内容</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-gray-50 dark:bg-white/5 border border-dashed border-gray-200 dark:border-white/10 rounded-[2.5rem] p-20 text-center">
              <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p className="text-gray-400 font-medium">展开“预览”以查看简历详细内容</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;