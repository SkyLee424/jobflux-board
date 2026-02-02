
import React, { useState, useRef } from 'react';
import { ChevronLeft, User, Mail, FileText, Upload, CheckCircle2, AlertCircle, Eye, RefreshCw, Terminal, FileCode, Download, Info, Briefcase, Code2, GraduationCap } from 'lucide-react';
import { useTranslation } from '../App';
import { User as UserType, InterviewConfig } from '../types';
import { GoogleGenAI } from '@google/genai';

interface ProfileProps {
  user: UserType;
  config: InterviewConfig;
  onUpdateUser: (user: UserType) => void;
  onUpdateResume: (resumeText: string, fileMeta?: Partial<InterviewConfig>) => void;
  onBack: () => void;
}

const Profile: React.FC<ProfileProps> = ({ user, config, onUpdateUser, onUpdateResume, onBack }) => {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [userInfo, setUserInfo] = useState({ username: user.username, email: user.email });
  const [resumeText, setResumeText] = useState(config.resumeText);
  const [resumeFileName, setResumeFileName] = useState(config.resumeFileName || '');
  const [resumeFileType, setResumeFileType] = useState(config.resumeFileType || '');
  const [resumeFileData, setResumeFileData] = useState(config.resumeFileData || '');
  const [isParsing, setIsParsing] = useState(false);
  const [showPreview, setShowPreview] = useState(!!config.resumeFileData || !!config.resumeText);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [error, setError] = useState<string | null>(null);

  const handleSaveInfo = (e: React.FormEvent) => {
    e.preventDefault();
    setSaveStatus('saving');
    setTimeout(() => {
      onUpdateUser({ ...user, ...userInfo });
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2000);
    }, 800);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setIsParsing(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const reader = new FileReader();

      const base64Promise = new Promise<string>((resolve, reject) => {
        reader.onload = () => {
          const base64 = (reader.result as string).split(',')[1];
          resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const base64Data = await base64Promise;

      let mimeType = file.type;
      if (!mimeType) {
        if (file.name.endsWith('.docx')) mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        else if (file.name.endsWith('.pdf')) mimeType = 'application/pdf';
      }

      // Enhanced prompt to extract structured data
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: {
          parts: [
            { inlineData: { data: base64Data, mimeType: mimeType || 'application/pdf' } },
            { text: `You are an elite technical recruiter and CV specialist. Parse this resume and provide a high-fidelity structured Markdown summary.
                     
                     Focus on:
                     1. **Candidate Profile**: Core identity and strengths.
                     2. **Work History**: Company, Role, Dates, and specifically technical achievements (use metrics where found).
                     3. **Project Portfolio**: Detailed project breakdown - tech stack used, complexity handled, and specific features implemented.
                     4. **Skill Matrix**: Group skills by category (Languages, Frameworks, Infrastructure, Tools).
                     5. **Educational Context**.

                     Use clear Markdown headers (##, ###). Ensure technical jargon is preserved accurately. This output will directly feed into an AI-led mock interview session.` }
          ]
        }
      });

      const extractedText = response.text || "";
      if (extractedText) {
        const meta = {
          resumeFileName: file.name,
          resumeFileType: mimeType,
          resumeFileData: base64Data
        };
        setResumeText(extractedText);
        setResumeFileName(file.name);
        setResumeFileType(mimeType);
        setResumeFileData(base64Data);
        onUpdateResume(extractedText, meta);
        setShowPreview(true);
      } else {
        throw new Error("No text extracted");
      }
    } catch (err) {
      console.error(err);
      setError(t.parsingError);
    } finally {
      setIsParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDownload = () => {
    if (!resumeFileData || !resumeFileName) return;
    const link = document.createElement('a');
    link.href = `data:${resumeFileType};base64,${resumeFileData}`;
    link.download = resumeFileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const isPDF = resumeFileType.includes('pdf');
  const isDOCX = resumeFileType.includes('wordprocessingml') || resumeFileName.endsWith('.docx');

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
            <h1 className="text-3xl font-bold tracking-tight dark:text-white">{t.userProfile}</h1>
            <p className="text-gray-400 text-sm font-medium mt-1 uppercase tracking-widest">{t.profileSub}</p>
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
              <h3 className="text-xl font-bold dark:text-white">{t.accountSettings}</h3>
            </div>

            <form onSubmit={handleSaveInfo} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">{t.username}</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input 
                    type="text" 
                    value={userInfo.username}
                    onChange={e => setUserInfo({ ...userInfo, username: e.target.value })}
                    className="w-full pl-12 pr-4 py-3 rounded-xl bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 focus:border-blue-500 outline-none text-sm dark:text-white transition-all shadow-sm"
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
                    onChange={e => setUserInfo({ ...userInfo, email: e.target.value })}
                    className="w-full pl-12 pr-4 py-3 rounded-xl bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 focus:border-blue-500 outline-none text-sm dark:text-white transition-all shadow-sm"
                  />
                </div>
              </div>

              <button 
                type="submit"
                disabled={saveStatus !== 'idle'}
                className="w-full bg-black dark:bg-white text-white dark:text-black py-4 rounded-2xl font-bold text-sm hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl disabled:opacity-50"
              >
                {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'saved' ? 'Saved!' : t.saveChanges}
              </button>
            </form>
          </div>

          <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-8 shadow-md transition-all">
            <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-4">{t.resumeStatus}</h4>
            <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/5">
              <div className="flex items-center gap-3 overflow-hidden">
                <FileText className="w-5 h-5 text-gray-400 flex-shrink-0" />
                <span className="text-sm font-bold dark:text-white truncate" title={resumeFileName || t.currentDoc}>
                  {resumeFileName || t.currentDoc}
                </span>
              </div>
              <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider flex-shrink-0 ${resumeText ? 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400' : 'bg-gray-200 text-gray-500 dark:bg-white/5 dark:text-gray-400 border border-gray-200 dark:border-none'}`}>
                {resumeText ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                {resumeText ? t.active : t.notLoaded}
              </div>
            </div>
            
            {resumeText && (
              <div className="mt-6 pt-6 border-t border-gray-100 dark:border-white/10 space-y-4">
                 <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-gray-400">
                    <span>Parsed Content</span>
                    <CheckCircle2 className="w-3 h-3 text-green-500" />
                 </div>
                 <div className="grid grid-cols-3 gap-2">
                    <div className="p-3 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-100 dark:border-white/5 flex flex-col items-center gap-1">
                       <Briefcase className="w-3 h-3 text-blue-500" />
                       <span className="text-[8px] font-bold">Experience</span>
                    </div>
                    <div className="p-3 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-100 dark:border-white/5 flex flex-col items-center gap-1">
                       <Code2 className="w-3 h-3 text-purple-500" />
                       <span className="text-[8px] font-bold">Projects</span>
                    </div>
                    <div className="p-3 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-100 dark:border-white/5 flex flex-col items-center gap-1">
                       <GraduationCap className="w-3 h-3 text-orange-500" />
                       <span className="text-[8px] font-bold">Education</span>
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
                <h3 className="text-xl font-bold dark:text-white">{t.resumeManagement}</h3>
              </div>
              
              <button 
                onClick={() => setShowPreview(!showPreview)}
                disabled={!resumeText}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all border ${showPreview ? 'bg-black text-white dark:bg-white dark:text-black border-black' : 'bg-white dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/10 shadow-sm'}`}
              >
                <Eye className="w-4 h-4" />
                {t.preview}
              </button>
            </div>

            <div 
              onClick={() => fileInputRef.current?.click()}
              className={`relative border-2 border-dashed rounded-[2rem] p-12 flex flex-col items-center justify-center text-center transition-all cursor-pointer group hover:border-blue-500 hover:bg-blue-50/10 dark:hover:bg-blue-500/5 ${isParsing ? 'opacity-50 pointer-events-none' : 'border-gray-300 dark:border-white/10 bg-gray-50/50 dark:bg-black/20'}`}
            >
              <input 
                type="file" 
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept=".pdf,.docx"
                className="hidden"
              />
              
              {isParsing ? (
                <div className="space-y-6 flex flex-col items-center">
                  <div className="relative">
                    <div className="absolute inset-0 rounded-full border-4 border-blue-500/20 border-t-blue-500 animate-spin"></div>
                    <RefreshCw className="w-16 h-16 text-blue-500 p-3" />
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-bold dark:text-white">{t.parsing}</p>
                    <p className="text-sm text-gray-400 font-medium mt-1">{t.geminiParsing}</p>
                  </div>
                  <div className="w-full max-w-xs bg-gray-200 dark:bg-white/10 h-1 rounded-full overflow-hidden mt-4">
                    <div className="bg-blue-500 h-full w-1/2 animate-[shimmer_1.5s_infinite] origin-left"></div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="w-20 h-20 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-3xl flex items-center justify-center mx-auto group-hover:scale-110 group-hover:bg-blue-500 group-hover:border-blue-500 transition-all shadow-sm">
                    <Upload className="w-10 h-10 text-gray-400 group-hover:text-white" />
                  </div>
                  <div>
                    <p className="text-lg font-bold dark:text-white group-hover:text-blue-500 transition-colors">{t.resumeUpload}</p>
                    <p className="text-sm text-gray-400 font-medium mt-1">{t.dropHere}</p>
                  </div>
                  <div className="flex items-center justify-center gap-4 text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-gray-600 pt-4">
                    <span className="px-3 py-1 border border-gray-200 dark:border-white/5 rounded-lg">PDF</span>
                    <span className="px-3 py-1 border border-gray-200 dark:border-white/5 rounded-lg">DOCX</span>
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

          {showPreview && (resumeFileData || resumeText) && (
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
                  <div className="bg-gray-100 dark:bg-black/40 p-1 sm:p-4 rounded-[2rem] border border-gray-200 dark:border-white/10 min-h-[400px]">
                    {isPDF && resumeFileData ? (
                      <iframe 
                        src={`data:application/pdf;base64,${resumeFileData}#toolbar=0&navpanes=0&scrollbar=1`}
                        className="w-full h-[800px] rounded-2xl border-none shadow-inner"
                        title="Resume Visual Preview"
                      />
                    ) : isDOCX ? (
                      <div className="flex flex-col items-center justify-center py-24 text-center px-8">
                         <div className="w-20 h-20 bg-blue-50 dark:bg-blue-500/10 rounded-3xl flex items-center justify-center mb-6 border border-blue-200 dark:border-blue-500/20">
                            <Info className="w-10 h-10 text-blue-500" />
                         </div>
                         <h4 className="text-lg font-bold dark:text-white mb-2">{t.docxNotSupported}</h4>
                         <p className="text-sm text-gray-400 font-medium max-w-sm">
                           {t.verificationText}
                         </p>
                      </div>
                    ) : null}
                  </div>

                  {resumeText && (
                    <div className="bg-white dark:bg-black/40 p-8 rounded-[2rem] border border-gray-200 dark:border-white/10">
                       <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-6 flex items-center gap-2">
                          <Terminal className="w-3 h-3" />
                          {t.extractedText} (Structured Analysis)
                       </h4>
                       <div className="max-h-[800px] overflow-y-auto pr-4 custom-scrollbar">
                         <div className="prose dark:prose-invert max-w-none text-sm leading-relaxed whitespace-pre-wrap text-gray-700 dark:text-gray-300 font-medium">
                           {resumeText}
                         </div>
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
