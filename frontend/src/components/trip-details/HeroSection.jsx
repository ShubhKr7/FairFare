import React from "react";
import { motion } from "framer-motion";
import { Pencil, Check, X, CalendarDays } from "lucide-react";
import { FaChartBar } from "react-icons/fa";
import DatePicker from "../DatePicker";
import { formatDateForPicker } from "../../utils/dateUtils";

/**
 * Renders the hero section with trip banner, name/edit form, description, dates.
 */
const HeroSection = ({
  loading,
  bannerUrl,
  bannerLightbox,
  setBannerLightbox,
  onBannerClick,
  onFileInputClick,
  isUploadingBanner,
  fileInputRef,
  onRemoveBanner,
  tripDetails,
  isEditing,
  editName,
  setEditName,
  editDescription,
  setEditDescription,
  editFrom,
  setEditFrom,
  editTo,
  setEditTo,
  saving,
  onSave,
  onCancel,
  onEdit,
  formatDateDisplay,
  navigate,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, ease: "easeOut", delay: 0.15 }}
      className="relative bg-zinc-900/60 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden shadow-xl mb-6 group/banner-container"
    >
      {/* Banner Image Area */}
      <div className="relative h-40 sm:h-56 w-full overflow-hidden bg-zinc-800">
        {bannerUrl ? (
          <img
            src={bannerUrl}
            alt="Trip Banner"
            onClick={() => setBannerLightbox(true)}
            className="w-full h-full object-cover transition-transform duration-700 group-hover/banner-container:scale-105 cursor-zoom-in"
          />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center opacity-80"
            style={{ background: generateGradient(tripDetails?.name) }}
          >
            <div className="absolute inset-0 bg-black/20 backdrop-blur-[2px]"></div>
            <svg className="w-12 h-12 text-white/20 relative z-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v16h16M12 12V4m-2 8h4" />
            </svg>
          </div>
        )}

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent pointer-events-none"></div>

        {/* Banner Actions */}
        <div className="absolute top-4 right-4 flex items-center gap-2">
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept="image/*"
            onChange={onBannerClick}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploadingBanner}
            className="flex items-center gap-2 px-3 py-1.5 bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/10 rounded-lg text-[10px] font-bold uppercase tracking-wider text-white transition-all active:scale-95"
          >
            {isUploadingBanner ? (
              <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" strokeDasharray="31.416" strokeDashoffset="10" />
              </svg>
            ) : (
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            )}
            {bannerUrl ? "Change Cover" : "Add Cover"}
          </button>
          {bannerUrl && (
            <button
              onClick={onRemoveBanner}
              disabled={isUploadingBanner}
              className="flex items-center gap-2 px-3 py-1.5 bg-red-900/40 hover:bg-red-900/60 backdrop-blur-md border border-red-500/20 rounded-lg text-[10px] font-bold uppercase tracking-wider text-red-300 hover:text-red-200 transition-all active:scale-95 disabled:opacity-50"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              Remove
            </button>
          )}
        </div>
      </div>

      <div className="px-5 py-5 sm:px-6 sm:py-6 relative">
        {/* Subtle Top Glow */}
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-indigo-500/0 via-indigo-500/50 to-indigo-500/0"></div>

        {loading ? (
          <div className="animate-pulse flex justify-between items-center">
            <div className="space-y-2 w-1/2">
              <div className="h-8 w-3/4 bg-zinc-800 rounded-lg"></div>
              <div className="h-3 w-1/2 bg-zinc-800 rounded-lg"></div>
            </div>
            <div className="h-10 w-24 bg-zinc-800 rounded-lg"></div>
          </div>
        ) : (
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            {/* Trip Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-1">
                <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest border border-indigo-500/20 px-1.5 rounded">
                  Trip #
                  {tripDetails?._id?.slice(-4).toUpperCase() || "0000"}
                </span>
              </div>

              {isEditing ? (
                <div className="space-y-3 mt-2">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full bg-zinc-800 border border-white/10 rounded-lg px-3 py-2 text-xl font-bold text-white focus:outline-none focus:border-indigo-500/50 transition-colors"
                    placeholder="Trip name"
                    autoFocus
                  />
                  <input
                    type="text"
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="w-full bg-zinc-800 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-300 focus:outline-none focus:border-indigo-500/50 transition-colors"
                    placeholder="Description (optional)"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <div className="relative">
                      <DatePicker
                        label="From"
                        placeholder="Start date"
                        value={editFrom}
                        onChange={(val) => setEditFrom(val)}
                        labelClassName="text-xs font-medium text-zinc-500 mb-1 block uppercase tracking-wider"
                        buttonClassName="bg-zinc-800 border border-white/10"
                      />
                    </div>
                    <div className="relative">
                      <DatePicker
                        label="To"
                        placeholder="End date"
                        value={editTo}
                        min={editFrom}
                        onChange={(val) => setEditTo(val)}
                        labelClassName="text-xs font-medium text-zinc-500 mb-1 block uppercase tracking-wider"
                        buttonClassName="bg-zinc-800 border border-white/10"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={onSave}
                      disabled={saving}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-colors disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {saving ? "Saving..." : "Save"}
                    </button>
                    <button
                      onClick={onCancel}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg text-xs font-bold transition-colors border border-white/10"
                    >
                      <X className="w-3.5 h-3.5" />
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2 group/title">
                    <h1 className="text-2xl sm:text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white via-zinc-200 to-zinc-500 tracking-tight truncate">
                      {tripDetails?.name}
                    </h1>
                    <button
                      onClick={onEdit}
                      className="p-1 rounded-md hover:bg-white/10 text-zinc-500 hover:text-indigo-400 transition-all"
                      title="Edit trip details"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-zinc-500 text-sm mt-1 line-clamp-1 max-w-xl font-medium">
                    {tripDetails?.description || "No description provided."}
                  </p>
                  <div className="flex items-center gap-2 mt-2 text-xs text-zinc-500">
                    <CalendarDays className="w-3.5 h-3.5 text-indigo-400/60" />
                    {tripDetails?.from || tripDetails?.to ? (
                      <>
                        <span className="font-medium">
                          {formatDateDisplay(tripDetails.from) || "No start date"}
                        </span>
                        <span className="text-zinc-700">→</span>
                        <span className="font-medium">
                          {formatDateDisplay(tripDetails.to) || "No end date"}
                        </span>
                      </>
                    ) : (
                      <span className="italic text-zinc-600">No dates set</span>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Compact Actions */}
            <div className="shrink-0 flex items-center gap-3 w-full md:w-auto mt-2 md:mt-0">
              <button
                onClick={() => navigate("/analytics", { state: { group: tripDetails } })}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl border border-white/5 hover:border-indigo-500/30 transition-all group"
              >
                <FaChartBar className="text-indigo-400 group-hover:text-indigo-300 text-xs" />
                <span className="text-xs font-bold uppercase tracking-wide">
                  Analytics
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};

// Helper to generate a unique, vibrant mesh gradient based on string hash
const generateGradient = (str) => {
  if (!str) return "linear-gradient(135deg, #1e1b4b, #18181b)";
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }

  const colors = [
    `hsl(${Math.abs(hash % 360)}, 70%, 40%)`,
    `hsl(${Math.abs((hash * 1.5) % 360)}, 65%, 35%)`,
    `hsl(${Math.abs((hash * 2) % 360)}, 60%, 25%)`,
  ];

  return `linear-gradient(135deg, ${colors[0]}, ${colors[1]}, ${colors[2]})`;
};

export default HeroSection;