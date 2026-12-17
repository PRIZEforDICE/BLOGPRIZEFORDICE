import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Settings2,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  GithubMediaConfig,
  IMAGE_FILE_INPUT_ACCEPT,
  loadGithubMediaConfig,
  loadPreferredUploadTarget,
  MediaUploadTarget,
  saveGithubMediaConfig,
  savePreferredUploadTarget,
  uploadImageToFirebase,
  uploadImageToGithub,
  validateImageFileOnly,
} from '../services/mediaUploadService';

interface ImageDeviceUploaderProps {
  onUploaded: (url: string, originalFileName: string) => void;
  variant?: 'compact' | 'panel';
  buttonLabel?: string;
}

export const ImageDeviceUploader: React.FC<ImageDeviceUploaderProps> = ({
  onUploaded,
  variant = 'compact',
  buttonLabel = 'อัปโหลดรูปจากเครื่อง',
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [target, setTarget] = useState<MediaUploadTarget>(() =>
    loadPreferredUploadTarget()
  );
  const [githubCfg, setGithubCfg] = useState<GithubMediaConfig>(() =>
    loadGithubMediaConfig()
  );
  const [showGithubSettings, setShowGithubSettings] = useState<boolean>(false);

  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleTargetChange = (nextTarget: MediaUploadTarget) => {
    setTarget(nextTarget);
    savePreferredUploadTarget(nextTarget);
    setErrorMsg(null);
    setSuccessMsg(null);
    if (nextTarget === 'github' && !githubCfg.token.trim()) {
      setShowGithubSettings(true);
    }
  };

  const handleSaveGithubCfg = () => {
    const saved = saveGithubMediaConfig(githubCfg);
    setGithubCfg(saved);
    setErrorMsg(null);
    if (saved.token) {
      setShowGithubSettings(false);
      setSuccessMsg('บันทึกการตั้งค่า GitHub ในเบราว์เซอร์นี้แล้ว');
    }
  };

  const handleClearGithubToken = () => {
    const cleared = saveGithubMediaConfig({ ...githubCfg, token: '' });
    setGithubCfg(cleared);
    setSuccessMsg(null);
  };

  const processSelectedFile = async (file: File | undefined | null) => {
    if (!file || uploading) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      validateImageFileOnly(file);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'ไม่รองรับไฟล์นี้ กรุณาเลือกไฟล์รูปภาพเท่านั้น'
      );
      return;
    }

    if (target === 'github' && !githubCfg.token.trim()) {
      setShowGithubSettings(true);
      setErrorMsg('กรุณาใส่ GitHub Token และกดบันทึกก่อนอัปโหลดรูปเข้า GitHub');
      return;
    }

    setUploading(true);
    setProgress(8);
    try {
      const result =
        target === 'github'
          ? await uploadImageToGithub(file, githubCfg, setProgress)
          : await uploadImageToFirebase(file, setProgress);

      onUploaded(result.url, file.name);
      setSuccessMsg(
        result.target === 'github'
          ? 'อัปโหลดรูปเข้า GitHub เรียบร้อยแล้ว'
          : 'อัปโหลดรูปขึ้น Firebase เรียบร้อยแล้ว'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'อัปโหลดรูปภาพไม่สำเร็จ กรุณาลองใหม่'
      );
    } finally {
      setUploading(false);
      setProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    void processSelectedFile(file);
  };

  return (
    <div className="space-y-2.5">
      <input
        ref={fileInputRef}
        type="file"
        accept={IMAGE_FILE_INPUT_ACCEPT}
        onChange={(e) => {
          void processSelectedFile(e.target.files?.[0]);
        }}
        className="hidden"
      />

      {/* Upload Target Switcher */}
      <div className="flex items-center justify-between gap-2">
        <div
          className="inline-flex items-center p-0.5 rounded-lg bg-neutral-100 border border-neutral-200/80"
          role="group"
          aria-label="เลือกปลายทางอัปโหลดรูปภาพ"
        >
          <button
            type="button"
            disabled={uploading}
            onClick={() => handleTargetChange('firebase')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
              target === 'firebase'
                ? 'bg-white text-[#111111] shadow-2xs'
                : 'text-neutral-500 hover:text-[#111111]'
            }`}
          >
            Firebase
          </button>
          <button
            type="button"
            disabled={uploading}
            onClick={() => handleTargetChange('github')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
              target === 'github'
                ? 'bg-white text-[#111111] shadow-2xs'
                : 'text-neutral-500 hover:text-[#111111]'
            }`}
          >
            GitHub
          </button>
        </div>

        {target === 'github' && (
          <button
            type="button"
            onClick={() => setShowGithubSettings((prev) => !prev)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-600 hover:text-[#7C3AED] transition-colors cursor-pointer"
          >
            <Settings2 className="w-3 h-3" />
            <span>{showGithubSettings ? 'ซ่อนตั้งค่า' : 'ตั้งค่า GitHub'}</span>
          </button>
        )}
      </div>

      {/* GitHub Repo & PAT Settings (Local Browser Only) */}
      {target === 'github' && showGithubSettings && (
        <div className="p-3 rounded-xl bg-[#FAFAFA] border border-neutral-200 space-y-2 text-[11px]">
          <div className="font-semibold text-[#111111]">
            ตั้งค่าอัปโหลดเข้า GitHub Repository
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <input
              type="text"
              value={githubCfg.owner}
              onChange={(e) =>
                setGithubCfg((prev) => ({ ...prev, owner: e.target.value }))
              }
              placeholder="Owner (เช่น PRIZEforDICE)"
              className="px-2.5 py-1.5 rounded-lg bg-white border border-neutral-200 focus:outline-none focus:border-[#7C3AED]"
            />
            <input
              type="text"
              value={githubCfg.repo}
              onChange={(e) =>
                setGithubCfg((prev) => ({ ...prev, repo: e.target.value }))
              }
              placeholder="Repo (เช่น BLOGPRIZEFORDICE)"
              className="px-2.5 py-1.5 rounded-lg bg-white border border-neutral-200 focus:outline-none focus:border-[#7C3AED]"
            />
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <input
              type="text"
              value={githubCfg.branch}
              onChange={(e) =>
                setGithubCfg((prev) => ({ ...prev, branch: e.target.value }))
              }
              placeholder="Branch (main)"
              className="px-2.5 py-1.5 rounded-lg bg-white border border-neutral-200 focus:outline-none focus:border-[#7C3AED]"
            />
            <input
              type="text"
              value={githubCfg.folder}
              onChange={(e) =>
                setGithubCfg((prev) => ({ ...prev, folder: e.target.value }))
              }
              placeholder="Folder (public/uploads)"
              className="px-2.5 py-1.5 rounded-lg bg-white border border-neutral-200 focus:outline-none focus:border-[#7C3AED]"
            />
          </div>
          <input
            type="password"
            value={githubCfg.token}
            onChange={(e) =>
              setGithubCfg((prev) => ({ ...prev, token: e.target.value }))
            }
            placeholder="GitHub Token (Fine-grained PAT: Contents Read & write)"
            autoComplete="off"
            className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-neutral-200 focus:outline-none focus:border-[#7C3AED]"
          />
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-[10px] text-neutral-500">
              Token เก็บเฉพาะในเบราว์เซอร์ของคุณเท่านั้น
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              {githubCfg.token && (
                <button
                  type="button"
                  onClick={handleClearGithubToken}
                  title="ลบ Token"
                  className="p-1.5 rounded-lg border border-neutral-200 text-neutral-500 hover:text-red-600 hover:border-red-200 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={handleSaveGithubCfg}
                className="px-2.5 py-1 rounded-lg bg-[#111111] hover:bg-[#7C3AED] text-white font-semibold transition-colors cursor-pointer"
              >
                บันทึก
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dropzone / Click Upload Surface */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!uploading) setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(false);
        }}
        onDrop={handleDrop}
        onClick={() => {
          if (!uploading) fileInputRef.current?.click();
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !uploading) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`rounded-xl border border-dashed transition-all cursor-pointer select-none ${
          variant === 'compact' ? 'px-3 py-3' : 'px-4 py-4'
        } ${
          isDragging
            ? 'border-[#7C3AED] bg-purple-50/70'
            : 'border-neutral-300 bg-[#FAFAFA] hover:border-[#7C3AED] hover:bg-purple-50/30'
        } ${uploading ? 'opacity-80 pointer-events-none' : ''}`}
      >
        <div className="flex items-center justify-center gap-2 text-center">
          {uploading ? (
            <Loader2 className="w-4 h-4 text-[#7C3AED] animate-spin shrink-0" />
          ) : (
            <Upload className="w-4 h-4 text-[#7C3AED] shrink-0" />
          )}
          <div className="text-xs font-semibold text-[#111111]">
            {uploading
              ? `กำลังอัปโหลดขึ้น ${target === 'github' ? 'GitHub' : 'Firebase'} (${progress}%)`
              : buttonLabel}
          </div>
        </div>
        <div className="mt-1 text-[10px] text-neutral-500 text-center">
          รองรับเฉพาะรูปภาพ JPG, PNG, WebP, GIF, AVIF สูงสุด 15 MB (ไม่รองรับคลิปวิดีโอ)
        </div>

        {uploading && (
          <div className="mt-2 h-1.5 w-full rounded-full bg-neutral-200 overflow-hidden">
            <div
              className="h-full bg-[#7C3AED] transition-all duration-200"
              style={{ width: `${Math.max(8, progress)}%` }}
            />
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="flex items-start gap-1.5 text-[11px] text-red-600 leading-relaxed">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && !errorMsg && (
        <div className="flex items-center gap-1.5 text-[11px] text-emerald-700">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
    </div>
  );
};
