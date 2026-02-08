import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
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
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">(
    "idle",
  );
  const [error, setError] = useState<string | null>(null);

  const initialized = useRef(false);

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
            // Get file metadata to know the file type
            const metadata = await fileService.getFileMetadata(
              data.resume_file_id,
            );
            setResumeFileName(metadata.file_name);
            setResumeFileType(metadata.content_type);

            // Get download URL for preview
            const downloadResponse = await fileService.getDownloadURL(
              data.resume_file_id,
            );

            // Fetch the file content for preview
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
            console.error("Failed to load resume file for preview:", fileErr);
            // File loading failed, but we can still show parsed content
          }
        }

        // Update parse status based on resume status
        if (data.status === ResumeStatus.PARSING) {
          setParseStatus("parsing");
          setIsParsing(true);
          // Start polling for status updates
          pollResumeStatus();
        } else if (data.status === ResumeStatus.SUCCESS) {
          setParseStatus("success");
        } else if (data.status === ResumeStatus.FAILED) {
          setParseStatus("error");
          setParseError("请重新上传，或重试解析");
        }
      } catch (err) {
        console.error("Failed to load resume data:", err);
        // Resume might not exist yet, which is fine
      }
    };

    loadResumeData();
  }, []);

  // Poll resume parsing status
  const pollResumeStatus = async () => {
    try {
      const data = await resumeService.pollResumeStatus({
        maxAttempts: 30,
        interval: 2000,
        onProgress: (attempt, status) => {
          console.log(`Polling attempt ${attempt}, status: ${status}`);
          if (status === ResumeStatus.PARSING) {
            setParseStatus("parsing");
          }
        },
      });

      // Parsing completed successfully
      setResumeData(data);
      setParseStatus("success");
      setIsParsing(false);
      setParseError(null);

      // Parse resume JSON content
      if (data.resume_json) {
        const content = resumeService.parseResumeJson(data.resume_json);
        setParsedContent(content);

        // Update parent component with parsed resume text and resume_id
        const resumeText = formatResumeText(content);
        onUpdateResume(resumeText, {
          resumeId: data.resume_id, // Store resume_id for API calls
          resumeFileName: resumeFileName,
          resumeFileType: resumeFileType,
          resumeFileData: resumeFileData,
          resumeFileId: data.resume_file_id,
        });
      }
    } catch (err) {
      console.error("Resume parsing failed:", err);
      setParseStatus("error");
      setIsParsing(false);
      setParseError("请重新上传，或重试解析");
    }
  };

  // Handle retry parsing for failed resumes
  const handleRetryParsing = async () => {
    if (!resumeData?.resume_file_id) {
      setParseError("无法重试：缺少文件信息");
      return;
    }

    setError(null);
    setParseError(null);
    setIsParsing(true);
    setParseStatus("parsing");

    try {
      // Trigger resume parsing with existing file
      await resumeService.parseResume(parseInt(resumeData.resume_file_id, 10));

      // Poll for parsing completion
      await pollResumeStatus();
    } catch (parseErr) {
      console.error("Resume parsing retry error:", parseErr);
      setParseStatus("error");
      setIsParsing(false);
      setParseError("简历解析重试失败");
    }
  };

  // Format parsed resume content to text
  const formatResumeText = (content: ParsedResumeContent): string => {
    const sections: string[] = [];

    if (content.skills && content.skills.length > 0) {
      sections.push("技能:\n" + content.skills.join("\n"));
    }

    if (content.projects && content.projects.length > 0) {
      sections.push("项目经验:\n" + content.projects.join("\n\n"));
    }

    if (content.educations && content.educations.length > 0) {
      sections.push("教育背景:\n" + content.educations.join("\n"));
    }

    if (content.work_experience && content.work_experience.length > 0) {
      sections.push("工作经验:\n" + content.work_experience.join("\n\n"));
    }

    return sections.join("\n\n");
  };

  const handleSaveInfo = async (e: React.FormEvent) => {
    e.preventDefault();

    setError(null);
    setSaveStatus("saving");

    try {
      // Call API to update profile
      await authService.updateProfile({
        username: userInfo.username,
        email: userInfo.email,
      });

      // Update local user state
      onUpdateUser({ ...user, ...userInfo });

      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 2000);
    } catch (err) {
      console.error("Failed to update profile:", err);
      setError(err instanceof Error ? err.message : "保存失败,请重试");
      setSaveStatus("idle");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const validTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    const isPDF = file.type === "application/pdf" || file.name.endsWith(".pdf");
    const isDOCX =
      file.type ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      file.name.endsWith(".docx");

    if (!isPDF && !isDOCX) {
      setError(t.invalidFileType || "仅支持 PDF 和 DOCX 格式");
      return;
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      setError(t.fileTooLarge || "文件大小不能超过 10MB");
      return;
    }

    setError(null);
    setParseError(null);
    setIsUploading(true);
    setUploadProgress(0);
    setParseStatus("idle");

    try {
      // Step 1: Upload file using FileService
      const result = await fileService.uploadWithProgress(
        1,
        file,
        (progress) => {
          setUploadProgress(Math.round(progress));
        },
      );

      // Read file as base64 for preview
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        reader.onload = () => {
          const base64 = (reader.result as string).split(",")[1];
          resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const base64Data = await base64Promise;

      // Update state with file information
      const meta = {
        resumeFileName: file.name,
        resumeFileType:
          file.type ||
          (file.name.endsWith(".pdf")
            ? "application/pdf"
            : "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
        resumeFileData: base64Data,
        resumeFileId: result.file_id.toString(),
      };

      setResumeFileName(file.name);
      setResumeFileType(meta.resumeFileType);
      setResumeFileData(base64Data);
      setShowPreview(true);
      setIsUploading(false);

      // Step 2: Trigger resume parsing
      setIsParsing(true);
      setParseStatus("parsing");

      try {
        await resumeService.parseResume(parseInt(result.file_id, 10));

        // Step 3: Poll for parsing completion
        await pollResumeStatus();
      } catch (parseErr) {
        console.error("Resume parsing error:", parseErr);
        setParseStatus("error");
        setIsParsing(false);
        setParseError(
          parseErr instanceof Error ? parseErr.message : "简历解析失败，请重试",
        );
      }
    } catch (err) {
      console.error("File upload error:", err);
      setError(
        err instanceof Error
          ? err.message
          : t.uploadError || "文件上传失败，请重试",
      );
      setIsUploading(false);
    } finally {
      setUploadProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDownload = async () => {
    if (!resumeFileName) return;

    try {
      // If we have resumeData with file_id, use API to get download URL
      if (resumeData?.resume_file_id) {
        const downloadResponse = await fileService.getDownloadURL(
          resumeData.resume_file_id,
        );
        const link = document.createElement("a");
        link.href = downloadResponse.download_url;
        link.download = resumeFileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
      // Fallback to base64 data if available (for newly uploaded files)
      else if (resumeFileData) {
        const link = document.createElement("a");
        link.href = `data:${resumeFileType};base64,${resumeFileData}`;
        link.download = resumeFileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (err) {
      console.error("Failed to download file:", err);
      setError("文件下载失败，请重试");
    }
  };

  const isPDF = resumeFileType.includes("pdf");
  const isDOCX =
    resumeFileType.includes("wordprocessingml") ||
    resumeFileName.endsWith(".docx");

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
              {t.userProfile}
            </h1>
            <p className="text-gray-400 text-sm font-medium mt-1 uppercase tracking-widest">
              {t.profileSub}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-8">
          <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-8 shadow-md transition-all">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 bg-blue-500/10 rounded-xl flex items-center justify-center">
                <User className="w-5 h-5 text-blue-500" />
              </div>
              <h3 className="text-xl font-bold dark:text-white">
                {t.accountSettings}
              </h3>
            </div>

            <form onSubmit={handleSaveInfo} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">
                  {t.username}
                </label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={userInfo.username}
                    onChange={(e) =>
                      setUserInfo({ ...userInfo, username: e.target.value })
                    }
                    className="w-full pl-12 pr-4 py-3 rounded-xl bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 focus:border-blue-500 outline-none text-sm dark:text-white transition-all shadow-sm"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">
                  {t.email}
                </label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="email"
                    value={userInfo.email}
                    onChange={(e) =>
                      setUserInfo({ ...userInfo, email: e.target.value })
                    }
                    className="w-full pl-12 pr-4 py-3 rounded-xl bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 focus:border-blue-500 outline-none text-sm dark:text-white transition-all shadow-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saveStatus !== "idle"}
                className="w-full bg-black dark:bg-white text-white dark:text-black py-4 rounded-2xl font-bold text-sm hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl disabled:opacity-50"
              >
                {saveStatus === "saving"
                  ? t.savingConfiguration || "Saving..."
                  : saveStatus === "saved"
                    ? t.configurationSaved || "Saved!"
                    : t.saveChanges}
              </button>

              {error && (
                <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-500/10 rounded-xl flex items-center gap-3 text-red-600 dark:text-red-400 text-xs font-medium">
                  <AlertCircle className="w-4 h-4" />
                  {error}
                </div>
              )}
            </form>
          </div>

          <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-8 shadow-md transition-all">
            <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-4">
              {t.resumeStatus}
            </h4>
            <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/5">
              <div className="flex items-center gap-3 overflow-hidden">
                <FileText className="w-5 h-5 text-gray-400 flex-shrink-0" />
                <span
                  className="text-sm font-bold dark:text-white truncate"
                  title={resumeFileName || t.currentDoc}
                >
                  {resumeFileName || t.currentDoc}
                </span>
              </div>
              <div
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider flex-shrink-0 ${
                  parseStatus === "success"
                    ? "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400"
                    : parseStatus === "parsing"
                      ? "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
                      : parseStatus === "error"
                        ? "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400"
                        : "bg-gray-200 text-gray-500 dark:bg-white/5 dark:text-gray-400 border border-gray-200 dark:border-none"
                }`}
              >
                {parseStatus === "success" && (
                  <CheckCircle2 className="w-3 h-3" />
                )}
                {parseStatus === "parsing" && (
                  <Loader2 className="w-3 h-3 animate-spin" />
                )}
                {parseStatus === "error" && <AlertCircle className="w-3 h-3" />}
                {parseStatus === "idle" && <AlertCircle className="w-3 h-3" />}
                {parseStatus === "success"
                  ? t.active
                  : parseStatus === "parsing"
                    ? "解析中"
                    : parseStatus === "error"
                      ? "解析失败"
                      : t.notLoaded}
              </div>
            </div>

            {parseStatus === "parsing" && (
              <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-500/10 rounded-xl flex items-center gap-3 text-blue-600 dark:text-blue-400 text-xs font-medium">
                <Loader2 className="w-4 h-4 animate-spin" />
                正在解析简历内容，请稍候...
              </div>
            )}

            {parseStatus === "error" && parseError && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-500/10 rounded-xl flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-red-600 dark:text-red-400 text-xs font-medium">
                  <AlertCircle className="w-4 h-4" />
                  {parseError}
                </div>
                <button
                  onClick={handleRetryParsing}
                  disabled={isParsing}
                  className="flex items-center gap-2 px-3 py-1.5 bg-red-100 dark:bg-red-900/30 hover:bg-red-200 dark:hover:bg-red-900/50 text-red-600 dark:text-red-400 rounded-lg text-xs font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${isParsing ? "animate-spin" : ""}`}
                  />
                  {isParsing ? "重试中..." : "重试解析"}
                </button>
              </div>
            )}

            {parseStatus === "success" && parsedContent && (
              <div className="mt-6 pt-6 border-t border-gray-100 dark:border-white/10 space-y-4">
                <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-gray-400">
                  <span>{t.parsedContent || "已解析内容"}</span>
                  <CheckCircle2 className="w-3 h-3 text-green-500" />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div
                    className={`p-3 rounded-xl border flex flex-col items-center gap-1 ${
                      parsedContent.work_experience &&
                      parsedContent.work_experience.length > 0
                        ? "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-500/20"
                        : "bg-gray-50 dark:bg-white/5 border-gray-100 dark:border-white/5"
                    }`}
                  >
                    <Briefcase
                      className={`w-3 h-3 ${parsedContent.work_experience && parsedContent.work_experience.length > 0 ? "text-blue-500" : "text-gray-400"}`}
                    />
                    <span className="text-[8px] font-bold">
                      {t.workExperience || "工作经验"}
                    </span>
                    {parsedContent.work_experience &&
                      parsedContent.work_experience.length > 0 && (
                        <span className="text-[8px] text-blue-500">
                          {parsedContent.work_experience.length} 项
                        </span>
                      )}
                  </div>
                  <div
                    className={`p-3 rounded-xl border flex flex-col items-center gap-1 ${
                      parsedContent.projects &&
                      parsedContent.projects.length > 0
                        ? "bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-500/20"
                        : "bg-gray-50 dark:bg-white/5 border-gray-100 dark:border-white/5"
                    }`}
                  >
                    <Code2
                      className={`w-3 h-3 ${parsedContent.projects && parsedContent.projects.length > 0 ? "text-purple-500" : "text-gray-400"}`}
                    />
                    <span className="text-[8px] font-bold">
                      {t.projectExperience || "项目经验"}
                    </span>
                    {parsedContent.projects &&
                      parsedContent.projects.length > 0 && (
                        <span className="text-[8px] text-purple-500">
                          {parsedContent.projects.length} 项
                        </span>
                      )}
                  </div>
                  <div
                    className={`p-3 rounded-xl border flex flex-col items-center gap-1 ${
                      parsedContent.educations &&
                      parsedContent.educations.length > 0
                        ? "bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-500/20"
                        : "bg-gray-50 dark:bg-white/5 border-gray-100 dark:border-white/5"
                    }`}
                  >
                    <GraduationCap
                      className={`w-3 h-3 ${parsedContent.educations && parsedContent.educations.length > 0 ? "text-orange-500" : "text-gray-400"}`}
                    />
                    <span className="text-[8px] font-bold">
                      {t.education || "教育背景"}
                    </span>
                    {parsedContent.educations &&
                      parsedContent.educations.length > 0 && (
                        <span className="text-[8px] text-orange-500">
                          {parsedContent.educations.length} 项
                        </span>
                      )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-8 md:p-10 shadow-md transition-all">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-500/10 rounded-xl flex items-center justify-center">
                  <FileCode className="w-5 h-5 text-purple-500" />
                </div>
                <h3 className="text-xl font-bold dark:text-white">
                  {t.resumeManagement}
                </h3>
              </div>

              <button
                onClick={() => setShowPreview(!showPreview)}
                disabled={!resumeData && !resumeFileData}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all border ${showPreview ? "bg-black text-white dark:bg-white dark:text-black border-black" : "bg-white dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/10 shadow-sm"} disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                <Eye className="w-4 h-4" />
                {t.preview}
              </button>
            </div>

            <div
              onClick={() => fileInputRef.current?.click()}
              className={`relative border-2 border-dashed rounded-[2rem] p-12 flex flex-col items-center justify-center text-center transition-all cursor-pointer group hover:border-blue-500 hover:bg-blue-50/10 dark:hover:bg-blue-500/5 ${isUploading ? "opacity-50 pointer-events-none" : "border-gray-300 dark:border-white/10 bg-gray-50/50 dark:bg-black/20"}`}
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept=".pdf,.docx"
                className="hidden"
              />

              {isUploading ? (
                <div className="space-y-6 flex flex-col items-center">
                  <div className="relative">
                    <div className="absolute inset-0 rounded-full border-4 border-blue-500/20 border-t-blue-500 animate-spin"></div>
                    <RefreshCw className="w-16 h-16 text-blue-500 p-3" />
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-bold dark:text-white">
                      {t.uploading || "上传中"}
                    </p>
                    <p className="text-sm text-gray-400 font-medium mt-1">
                      {uploadProgress}%
                    </p>
                  </div>
                  <div className="w-full max-w-xs bg-gray-200 dark:bg-white/10 h-2 rounded-full overflow-hidden mt-4">
                    <div
                      className="bg-blue-500 h-full transition-all duration-300 ease-out"
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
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
                  <div className="flex items-center justify-center gap-4 text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-gray-600 pt-4">
                    <span className="px-3 py-1 border border-gray-200 dark:border-white/5 rounded-lg">
                      PDF
                    </span>
                    <span className="px-3 py-1 border border-gray-200 dark:border-white/5 rounded-lg">
                      DOCX
                    </span>
                    <span className="px-3 py-1 border border-gray-200 dark:border-white/5 rounded-lg text-gray-300 dark:text-gray-700">
                      MAX 10MB
                    </span>
                  </div>
                </div>
              )}
            </div>

            {error && (
              <div className="mt-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-500/10 rounded-2xl flex items-center gap-3 text-red-600 dark:text-red-400 text-sm font-medium animate-in slide-in-from-top-2">
                <AlertCircle className="w-4 h-4" />
                {error}
              </div>
            )}
          </div>

          {showPreview && (resumeFileData || parsedContent) && (
            <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-8 md:p-10 shadow-md animate-in slide-in-from-top-6 duration-500 overflow-hidden relative transition-all">
              <div className="absolute top-0 right-0 p-8 opacity-5">
                <FileText className="w-32 h-32" />
              </div>

              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4 relative z-10">
                <h3 className="text-xl font-bold dark:text-white flex items-center gap-3">
                  <div className="w-1.5 h-6 bg-green-500 rounded-full shadow-[0_0_10px_rgba(34,197,94,0.5)]"></div>
                  {t.resumePreview}
                </h3>

                {resumeFileData && (
                  <button
                    onClick={handleDownload}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white dark:bg-white/5 text-gray-600 dark:text-gray-300 text-xs font-black uppercase tracking-widest hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-all shadow-sm border border-gray-200 dark:border-white/10"
                  >
                    <Download className="w-4 h-4" />
                    {t.downloadOriginal}
                  </button>
                )}
              </div>

              <div className="space-y-8 relative z-10">
                {resumeFileData && (
                  <div className="bg-gray-100 dark:bg-black/40 p-1 sm:p-4 rounded-[2rem] border border-gray-200 dark:border-white/10 min-h-[400px]">
                    {isPDF ? (
                      <iframe
                        src={`data:application/pdf;base64,${resumeFileData}#toolbar=0&navpanes=0&scrollbar=1`}
                        className="w-full h-[800px] border-none shadow-inner"
                        title="Resume Visual Preview"
                      />
                    ) : isDOCX ? (
                      <div className="flex flex-col items-center justify-center py-24 text-center px-8">
                        <div className="w-20 h-20 bg-blue-50 dark:bg-blue-500/10 rounded-3xl flex items-center justify-center mb-6 border border-blue-200 dark:border-blue-500/20">
                          <Info className="w-10 h-10 text-blue-500" />
                        </div>
                        <h4 className="text-lg font-bold dark:text-white mb-2">
                          {t.docxNotSupported}
                        </h4>
                        <p className="text-sm text-gray-400 font-medium max-w-sm">
                          {t.verificationText}
                        </p>
                      </div>
                    ) : null}
                  </div>
                )}

                {parsedContent && parseStatus === "success" && (
                  <div className="bg-white dark:bg-black/40 p-8 rounded-[2rem] border border-gray-200 dark:border-white/10">
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-6 flex items-center gap-2">
                      <Terminal className="w-3 h-3" />
                      {t.parsedResumeContent || "解析后的简历内容"}
                    </h4>
                    <div className="max-h-[800px] overflow-y-auto pr-4 custom-scrollbar space-y-6">
                      {parsedContent.skills &&
                        parsedContent.skills.length > 0 && (
                          <div className="space-y-3">
                            <h5 className="text-sm font-bold text-blue-600 dark:text-blue-400 flex items-center gap-2">
                              <div className="w-1 h-4 bg-blue-500 rounded-full"></div>
                              技能
                            </h5>
                            <div className="pl-4 space-y-2">
                              {(parsedContent.skills || []).map(
                                (skill, idx) => (
                                  <p
                                    key={idx}
                                    className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed"
                                  >
                                    • {skill}
                                  </p>
                                ),
                              )}
                            </div>
                          </div>
                        )}

                      {parsedContent.projects &&
                        parsedContent.projects.length > 0 && (
                          <div className="space-y-3">
                            <h5 className="text-sm font-bold text-purple-600 dark:text-purple-400 flex items-center gap-2">
                              <div className="w-1 h-4 bg-purple-500 rounded-full"></div>
                              {t.projectExperience || "项目经验"}
                            </h5>
                            <div className="pl-4 space-y-4">
                              {(parsedContent.projects || []).map(
                                (project, idx) => (
                                  <div
                                    key={idx}
                                    className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap border-l-2 border-purple-200 dark:border-purple-800 pl-4"
                                  >
                                    {project}
                                  </div>
                                ),
                              )}
                            </div>
                          </div>
                        )}

                      {parsedContent.educations &&
                        parsedContent.educations.length > 0 && (
                          <div className="space-y-3">
                            <h5 className="text-sm font-bold text-orange-600 dark:text-orange-400 flex items-center gap-2">
                              <div className="w-1 h-4 bg-orange-500 rounded-full"></div>
                              {t.education || "教育背景"}
                            </h5>
                            <div className="pl-4 space-y-2">
                              {(parsedContent.educations || []).map(
                                (edu, idx) => (
                                  <p
                                    key={idx}
                                    className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed"
                                  >
                                    • {edu}
                                  </p>
                                ),
                              )}
                            </div>
                          </div>
                        )}

                      {parsedContent.work_experience &&
                        parsedContent.work_experience.length > 0 && (
                          <div className="space-y-3">
                            <h5 className="text-sm font-bold text-green-600 dark:text-green-400 flex items-center gap-2">
                              <div className="w-1 h-4 bg-green-500 rounded-full"></div>
                              {t.workExperience || "工作经验"}
                            </h5>
                            <div className="pl-4 space-y-4">
                              {(parsedContent.work_experience || []).map(
                                (exp, idx) => (
                                  <div
                                    key={idx}
                                    className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap border-l-2 border-green-200 dark:border-green-800 pl-4"
                                  >
                                    {exp}
                                  </div>
                                ),
                              )}
                            </div>
                          </div>
                        )}

                      {resumeData?.target_job && (
                        <div className="space-y-3 pt-4 border-t border-gray-200 dark:border-white/10">
                          <h5 className="text-sm font-bold text-gray-600 dark:text-gray-400 flex items-center gap-2">
                            <div className="w-1 h-4 bg-gray-500 rounded-full"></div>
                            目标职位
                          </h5>
                          <p className="pl-4 text-sm text-gray-700 dark:text-gray-300">
                            {resumeData.target_job}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;
