"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type PointerEvent } from "react";
import { Download, ImagePlus, Link2, Share2, Sparkles, Upload, ZoomIn, ZoomOut } from "lucide-react";

type Frame = {
  id: string;
  name: string;
  category: string;
  label: string;
  accent: string;
  tagline: string;
  bnTitle: string;
  group: string;
};

const FRAMES: Frame[] = [
  { id: "proud-farmer", name: "Proud Farmer", category: "Farmers & Identity", label: "PROUD FARMER", accent: "#F4B400", tagline: "GROWING WITH PRIDE", bnTitle: "আমি গর্বিত, আমি কৃষক", group: "farmer" },
  { id: "agri-identity", name: "My Agriculture Identity", category: "Farmers & Identity", label: "MY AGRICULTURE IDENTITY", accent: "#27AE60", tagline: "AGRICULTURE IS MY IDENTITY", bnTitle: "কৃষিই আমার পরিচয়", group: "farmer" },
  { id: "smart-farmer", name: "Smart Farmer", category: "Farmers & Identity", label: "SMART FARMER", accent: "#F4B400", tagline: "MODERN FARMING, PROSPEROUS BANGLADESH", bnTitle: "আধুনিক কৃষক, সমৃদ্ধ বাংলাদেশ", group: "farmer" },
  { id: "future-farmer", name: "Farmer of the Future", category: "Farmers & Identity", label: "FARMER OF THE FUTURE", accent: "#27AE60", tagline: "TOMORROW STARTS IN OUR FIELDS", bnTitle: "আগামীর কৃষি, আগামীর সম্ভাবনা", group: "farmer" },
  { id: "first-harvest", name: "My First Harvest", category: "Harvest & Achievement", label: "MY FIRST HARVEST", accent: "#F4B400", tagline: "THE FRUIT OF MY HARD WORK", bnTitle: "আমার পরিশ্রমের ফসল", group: "harvest" },
  { id: "harvest-story", name: "My Harvest Story", category: "Harvest & Achievement", label: "MY HARVEST STORY", accent: "#27AE60", tagline: "MY LAND, MY ACHIEVEMENT", bnTitle: "আমার জমি, আমার অর্জন", group: "harvest" },
  { id: "proud-harvest", name: "Proud Harvest", category: "Harvest & Achievement", label: "PROUD HARVEST", accent: "#F4B400", tagline: "A FARMER'S SMILE, A NATION'S PRIDE", bnTitle: "ফসলের হাসি, কৃষকের গর্ব", group: "harvest" },
  { id: "plant-lover", name: "Plant Lover", category: "Gardening & Nature", label: "PLANT LOVER", accent: "#27AE60", tagline: "MY LOVE, MY LITTLE GREEN WORLD", bnTitle: "গাছ আমার ভালোবাসা", group: "garden" },
  { id: "green-garden", name: "My Green Garden", category: "Gardening & Nature", label: "MY GREEN GARDEN", accent: "#27AE60", tagline: "A GREENER WAY OF LIFE", bnTitle: "সবুজে সাজাই জীবন", group: "garden" },
  { id: "rooftop-garden", name: "My Rooftop Garden", category: "Gardening & Nature", label: "ROOFTOP GARDEN", accent: "#F4B400", tagline: "GREEN TOUCH ABOVE THE CITY", bnTitle: "ছাদবাগানে সবুজের ছোঁয়া", group: "garden" },
  { id: "nature-lover", name: "Nature Lover", category: "Gardening & Nature", label: "NATURE LOVER", accent: "#27AE60", tagline: "CONNECTED TO NATURE", bnTitle: "প্রকৃতির সঙ্গে আমার বন্ধন", group: "garden" },
  { id: "agri-entrepreneur", name: "Agri Entrepreneur", category: "Business & Entrepreneurship", label: "AGRI ENTREPRENEUR", accent: "#F4B400", tagline: "GROWING IDEAS INTO IMPACT", bnTitle: "কৃষিই আমার উদ্যোগ", group: "business" },
  { id: "agri-business", name: "My Agriculture Business", category: "Business & Entrepreneurship", label: "MY AGRICULTURE BUSINESS", accent: "#27AE60", tagline: "BUILDING TOMORROW THROUGH AGRICULTURE", bnTitle: "কৃষিতে গড়ি ভবিষ্যৎ", group: "business" },
  { id: "nursery-owner", name: "Nursery Owner", category: "Business & Entrepreneurship", label: "NURSERY OWNER", accent: "#F4B400", tagline: "GROWING AND SHARING GREEN DREAMS", bnTitle: "সবুজের স্বপ্ন বিক্রি করি", group: "business" },
  { id: "future-agriculturist", name: "Future Agriculturist", category: "Education & Innovation", label: "FUTURE AGRICULTURIST", accent: "#27AE60", tagline: "LEARNING TODAY, LEADING TOMORROW", bnTitle: "আমি আগামীর কৃষিবিদ", group: "education" },
  { id: "agri-student", name: "Agriculture Student", category: "Education & Innovation", label: "AGRICULTURE STUDENT", accent: "#F4B400", tagline: "LEARN • DISCOVER • GROW", bnTitle: "শিখছি, জানছি, এগিয়ে যাচ্ছি", group: "education" },
  { id: "agri-creator", name: "Agri Creator", category: "Education & Innovation", label: "AGRI CREATOR", accent: "#27AE60", tagline: "SHARING STORIES THAT GROW", bnTitle: "কৃষির গল্প ছড়িয়ে দিই", group: "education" },
  { id: "smart-agriculture", name: "Smart Agriculture", category: "Education & Innovation", label: "SMART AGRICULTURE", accent: "#F4B400", tagline: "INNOVATION ROOTED IN THE FIELD", bnTitle: "প্রযুক্তির ছোঁয়ায় আধুনিক কৃষি", group: "education" },
];

const CATEGORIES = ["All Frames", ...Array.from(new Set(FRAMES.map((frame) => frame.category)))];
const OUTPUTS = [
  { id: "portrait", label: "Portrait", width: 1080, height: 1350, ratio: "4:5" },
  { id: "square", label: "Square", width: 1080, height: 1080, ratio: "1:1" },
  { id: "story", label: "Story", width: 1080, height: 1920, ratio: "9:16" },
  { id: "landscape", label: "Landscape", width: 1200, height: 630, ratio: "1200:630" },
] as const;

type OutputId = (typeof OUTPUTS)[number]["id"];

function trackStudioEvent(eventName: string, parameters: Record<string, string | number | boolean> = {}) {
  if (typeof window === "undefined") return;
  const analyticsWindow = window as Window & { gtag?: (...args: unknown[]) => void };
  analyticsWindow.gtag?.("event", eventName, { event_category: "photo_frame_maker", ...parameters });
}

function drawArtwork(
  canvas: HTMLCanvasElement,
  photo: HTMLImageElement | null,
  logo: HTMLImageElement | null,
  frame: Frame,
  zoom: number,
  offset: { x: number; y: number },
  output: (typeof OUTPUTS)[number],
  personal: { name: string; district: string; upazila: string; identity: string; message: string },
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width, height } = output;
  canvas.width = width;
  canvas.height = height;

  ctx.fillStyle = "#eef4ec";
  ctx.fillRect(0, 0, width, height);

  if (photo) {
    const scale = Math.max(width / photo.naturalWidth, height / photo.naturalHeight) * zoom;
    const drawWidth = photo.naturalWidth * scale;
    const drawHeight = photo.naturalHeight * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.clip();
    ctx.drawImage(photo, (width - drawWidth) / 2 + offset.x, (height - drawHeight) / 2 + offset.y, drawWidth, drawHeight);
    ctx.restore();
  } else {
    ctx.fillStyle = "#dcebdd";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#0b6b3a";
    ctx.textAlign = "center";
    ctx.font = "700 46px system-ui, sans-serif";
    ctx.fillText("YOUR PHOTO", width / 2, height / 2 - 20);
    ctx.font = "400 25px system-ui, sans-serif";
    ctx.fillStyle = "#42664d";
    ctx.fillText("Upload an agricultural photograph", width / 2, height / 2 + 28);
  }

  const scale = width / 1080;
  const footerHeight = Math.round(260 * scale);
  const headerHeight = Math.round(118 * scale);
  ctx.fillStyle = "rgba(7, 48, 30, 0.86)";
  ctx.fillRect(0, 0, width, headerHeight);
  ctx.fillStyle = frame.accent;
  ctx.fillRect(Math.round(48 * scale), Math.round(38 * scale), Math.round(8 * scale), Math.round(46 * scale));
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 ${Math.round(31 * scale)}px system-ui, sans-serif`;
  ctx.fillText(frame.category.toUpperCase(), Math.round(78 * scale), Math.round(68 * scale), width - Math.round(130 * scale));
  const motif = frame.group === "farmer" ? "🌾" : frame.group === "harvest" ? "🌽" : frame.group === "garden" ? "🌿" : frame.group === "business" ? "🌱" : "🔬";
  ctx.textAlign = "right"; ctx.font = `${Math.round(38 * scale)}px system-ui, sans-serif`; ctx.fillText(motif, width - Math.round(55 * scale), Math.round(76 * scale));

  ctx.fillStyle = "rgba(7, 48, 30, 0.94)";
  ctx.fillRect(0, height - footerHeight, width, footerHeight);
  ctx.fillStyle = frame.accent;
  ctx.fillRect(0, height - footerHeight, width, Math.max(5, Math.round(7 * scale)));
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 ${Math.round(39 * scale)}px "Noto Sans Bengali", system-ui, sans-serif`;
  ctx.fillText(frame.bnTitle, Math.round(58 * scale), height - Math.round(160 * scale), width - Math.round(116 * scale));
  ctx.fillStyle = "#e8f1e8";
  ctx.font = `600 ${Math.round(23 * scale)}px system-ui, sans-serif`;
  ctx.fillText("GROWING LIFE. SHAPING THE FUTURE.", Math.round(60 * scale), height - Math.round(105 * scale), width - Math.round(120 * scale));
  if (personal.name || personal.district || personal.upazila || personal.identity || personal.message) {
    const details = [personal.name, [personal.district, personal.upazila, personal.identity].filter(Boolean).join(" · "), personal.message].filter(Boolean);
    ctx.textAlign = "left"; ctx.fillStyle = "#ffffff"; ctx.font = `600 ${Math.round(20 * scale)}px "Noto Sans Bengali", system-ui, sans-serif`;
    details.slice(0, 3).forEach((line, index) => ctx.fillText(line, Math.round(60 * scale), height - Math.round(225 * scale) + index * Math.round(25 * scale), width - Math.round(120 * scale)));
  }
  if (logo) {
    const logoX = Math.round(58 * scale);
    const logoY = height - Math.round(59 * scale);
    const logoWidth = Math.round(142 * scale);
    const logoHeight = Math.round(35 * scale);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(logoX, logoY, logoWidth + Math.round(16 * scale), logoHeight + Math.round(10 * scale), Math.round(7 * scale));
    ctx.fill();
    ctx.drawImage(logo, logoX + Math.round(8 * scale), logoY + Math.round(5 * scale), logoWidth, logoHeight);
  } else {
    ctx.fillStyle = frame.accent;
    ctx.font = `900 ${Math.round(34 * scale)}px system-ui, sans-serif`;
    ctx.fillText("AGRIVA", Math.round(60 * scale), height - Math.round(28 * scale));
  }
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 ${Math.round(22 * scale)}px system-ui, sans-serif`;
  ctx.fillText("AGRIVA.COM.BD", width - Math.round(60 * scale), height - Math.round(31 * scale));
}

export default function CreativeStudioClient() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const photoRef = useRef<HTMLImageElement | null>(null);
  const logoRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef<{ x: number; y: number; offsetX: number; offsetY: number } | null>(null);
  const [photoName, setPhotoName] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All Frames");
  const [selectedFrameId, setSelectedFrameId] = useState(FRAMES[0].id);
  const [outputId, setOutputId] = useState<OutputId>("portrait");
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [format, setFormat] = useState<"png" | "jpeg">("png");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [logoReady, setLogoReady] = useState(false);
  const [personal, setPersonal] = useState({ name: "", district: "", upazila: "", identity: "", message: "" });

  const selectedFrame = FRAMES.find((frame) => frame.id === selectedFrameId) ?? FRAMES[0];
  const output = OUTPUTS.find((item) => item.id === outputId) ?? OUTPUTS[0];
  const visibleFrames = useMemo(
    () => selectedCategory === "All Frames" ? FRAMES : FRAMES.filter((frame) => frame.category === selectedCategory),
    [selectedCategory],
  );

  useEffect(() => {
    const requestedFrameId = new URLSearchParams(window.location.search).get("frame");
    const requestedFrame = FRAMES.find((frame) => frame.id === requestedFrameId);
    if (requestedFrame) {
      setSelectedFrameId(requestedFrame.id);
      setSelectedCategory(requestedFrame.category);
      trackStudioEvent("frame_select", { frame_id: requestedFrame.id, source: "landing_page" });
    }
    const logo = new Image();
    logo.onload = () => {
      logoRef.current = logo;
      setLogoReady(true);
    };
    logo.src = "/branding/agriva-agriculture-brand-logo.svg";
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) drawArtwork(canvas, photoRef.current, logoRef.current, selectedFrame, zoom, offset, output, personal);
  }, [selectedFrame, zoom, offset, output, photoUrl, logoReady, personal]);

  useEffect(() => () => {
    if (photoUrl) URL.revokeObjectURL(photoUrl);
  }, [photoUrl]);

  const onFileChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMessage("Please choose a JPG, PNG or WEBP image.");
      event.target.value = "";
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setMessage("Image must be 12 MB or smaller.");
      event.target.value = "";
      return;
    }
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      photoRef.current = image;
      setPhotoUrl(url);
      setPhotoName(file.name);
      trackStudioEvent("photo_upload", { file_type: file.type });
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setMessage("Photo ready. Drag the preview or adjust zoom to frame it.");
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      setMessage("This image could not be opened. Please try another file.");
    };
    image.src = url;
    event.target.value = "";
  }, []);

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!photoRef.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { x: event.clientX, y: event.clientY, offsetX: offset.x, offsetY: offset.y };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = output.width / rect.width;
    const scaleY = output.height / rect.height;
    setOffset({
      x: Math.max(-output.width, Math.min(output.width, dragRef.current.offsetX + (event.clientX - dragRef.current.x) * scaleX)),
      y: Math.max(-output.height, Math.min(output.height, dragRef.current.offsetY + (event.clientY - dragRef.current.y) * scaleY)),
    });
  };

  const handlePointerUp = () => { dragRef.current = null; };

  const download = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !photoRef.current) {
      setMessage("Upload a photo first to create your design.");
      return;
    }
    setBusy(true);
    try {
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((result) => result ? resolve(result) : reject(new Error("Image export failed")), format === "png" ? "image/png" : "image/jpeg", 0.94);
      });
      trackStudioEvent("photo_frame_created", { frame_id: selectedFrame.id, format, output_size: output.id });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `agriva-creative-studio-${selectedFrame.id}.${format === "png" ? "png" : "jpg"}`;
      link.click();
      URL.revokeObjectURL(url);
      trackStudioEvent("photo_frame_download", { frame_id: selectedFrame.id, format, output_size: output.id });
      setMessage("Your AGRIVA design has been downloaded.");
    } catch {
      setMessage("Could not export this image. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const shareDesign = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !photoRef.current) {
      setMessage("Upload a photo first to create your design.");
      return;
    }
    try {
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((result) => result ? resolve(result) : reject(new Error("Image export failed")), "image/png");
      });
      trackStudioEvent("photo_frame_created", { frame_id: selectedFrame.id, format: "png", output_size: output.id });
      const file = new File([blob], "agriva-creative.png", { type: "image/png" });
      if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
        await navigator.share({ title: "My AGRIVA Creative", text: "Create your own free agriculture photo frame with AGRIVA.", files: [file] });
        trackStudioEvent("photo_frame_share", { method: "native_share", frame_id: selectedFrame.id });
        setMessage("Share sheet opened. Choose your app to share the image.");
      } else {
        await navigator.clipboard.writeText("Create your own free agriculture photo frame: https://agriva.com.bd/photo-frame-maker");
        setMessage("Studio link copied. Download your design and attach it in your social post.");
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setMessage("Sharing is unavailable here. Download the image and share it from your gallery.");
    }
  };

  const shareFacebook = () => {
    trackStudioEvent("photo_frame_share", { method: "facebook", frame_id: selectedFrame.id });
    window.open("https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent("https://agriva.com.bd/photo-frame-maker"), "_blank", "noopener,noreferrer");
    setMessage("Facebook share opened. Download your design and attach the image to your post.");
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText("https://agriva.com.bd/photo-frame-maker");
      trackStudioEvent("photo_frame_share", { method: "copy_link" });
      setMessage("AGRIVA Photo Frame Maker link copied.");
    } catch {
      setMessage("Copy is unavailable in this browser. Use https://agriva.com.bd/photo-frame-maker");
    }
  };

  const resetPhoto = () => { setZoom(1); setOffset({ x: 0, y: 0 }); };

  const shareCaption = `আমি গর্বিত — ${selectedFrame.bnTitle}।\nআমার পরিচয়, আমার গর্ব, আমার কৃষি।\nCreated with AGRIVA Creative Studio.\nAGRIVA\nGROWING LIFE. SHAPING THE FUTURE.\nAGRIVA.com.bd`;
  const englishCaption = `Proud to be part of agriculture. ${selectedFrame.name}.\nMy identity, my pride, my agriculture.\nCreated with AGRIVA Creative Studio.\nAGRIVA — GROWING LIFE. SHAPING THE FUTURE.\nAGRIVA.com.bd`;
  const copyCaption = async (caption: string) => { try { await navigator.clipboard.writeText(caption); setMessage("Sharing caption copied."); } catch { setMessage("Copy is unavailable in this browser."); } };

  return (
    <main className="min-h-screen bg-[#f5f8f3] pb-16 text-slate-900">
      <section className="relative overflow-hidden bg-[#0B6B3A] px-4 py-12 text-white sm:py-16">
        <div className="mx-auto max-w-7xl">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-100"><Sparkles size={15} /> Free agriculture design tool</p>
          <div className="grid items-center gap-8 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <h1 className="max-w-3xl text-3xl font-black leading-tight tracking-tight sm:text-5xl">Free Agriculture Photo Frame Maker – Create Your Own AGRIVA Photo Frame</h1>
              <p className="mt-5 max-w-2xl text-base leading-8 text-emerald-50 sm:text-lg">My identity, my pride, my agriculture. Create a design that celebrates your connection with farming, nature and growth.</p>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-emerald-100 sm:text-base">আপনার কৃষি, ফসল, গাছপালা কিংবা খামারের ছবি দিয়ে তৈরি করুন সুন্দর AGRIVA ব্র্যান্ডেড সোশ্যাল মিডিয়া পোস্ট।</p>
              <a href="#studio-editor" className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#f4b400] px-6 py-3 font-extrabold text-[#173b26] shadow-lg transition hover:bg-amber-300">CREATE YOUR DESIGN <span aria-hidden="true">→</span></a>
            </div>
            <div className="mx-auto w-full max-w-xs rounded-[2rem] border border-white/20 bg-white/10 p-3 shadow-2xl backdrop-blur-sm">
              <div className="rounded-[1.5rem] bg-[#e8f1e7] p-3 text-center text-[#0b4f32]">
                <div className="flex aspect-[4/5] flex-col items-center justify-center rounded-xl border border-dashed border-emerald-700/30 bg-gradient-to-br from-emerald-100 to-lime-50 px-4">
                  <span className="text-5xl">🌾</span><strong className="mt-3 text-xl">MY HARVEST</strong><span className="mt-1 text-xs font-semibold tracking-widest">GROWN WITH CARE</span>
                  <span className="mt-8 text-lg font-black">AGRIVA</span><span className="text-[10px] font-bold">AGRIVA.COM.BD</span>
                </div>
              </div>
              <p className="pt-3 text-center text-xs font-semibold text-emerald-50">আমার পরিচয়, আমার গর্ব, আমার কৃষি।</p>
            </div>
          </div>
        </div>
      </section>

      <section id="studio-editor" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-xs font-extrabold uppercase tracking-[0.2em] text-emerald-700">Your creative workspace</p><h2 className="mt-2 text-2xl font-black sm:text-3xl">Create your AGRIVA design</h2><p className="mt-2 text-sm text-slate-600">Choose your identity, personalize the design, then download and proudly share.</p></div>
          <span className="rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-900">Free · No account needed · AGRIVA brand signature included</span>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.82fr)]">
          <div className="rounded-3xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h3 className="font-extrabold">Live preview</h3><span className="text-xs text-slate-500">{output.width} × {output.height}px</span></div>
            <div className="mx-auto max-w-[430px] overflow-hidden rounded-xl bg-slate-100 shadow-inner">
              <canvas ref={canvasRef} aria-label="Live AGRIVA creative preview. Drag to reposition your photo." onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerCancel={handlePointerUp} className="block h-auto w-full touch-none cursor-grab active:cursor-grabbing" style={{ aspectRatio: `${output.width} / ${output.height}` }} />
            </div>
            <p className="mt-3 text-center text-xs text-slate-500">Drag your photo to reposition it inside the frame.</p>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {OUTPUTS.map((item) => <button key={item.id} type="button" onClick={() => { setOutputId(item.id); resetPhoto(); }} aria-pressed={outputId === item.id} className={`rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition ${outputId === item.id ? "border-emerald-700 bg-emerald-50 text-emerald-900" : "border-slate-200 text-slate-600 hover:border-emerald-300"}`}><span className="block">{item.label}</span><span className="mt-1 block font-medium opacity-70">{item.ratio}</span></button>)}
            </div>
          </div>

          <div className="space-y-5">
            <div className="rounded-3xl border border-emerald-100 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between"><h3 className="font-extrabold">1. Choose a frame</h3><span className="text-xs text-slate-500">{visibleFrames.length} designs</span></div>
              <div className="mb-4 flex gap-2 overflow-x-auto pb-2">
                {CATEGORIES.map((category) => <button key={category} type="button" onClick={() => setSelectedCategory(category)} className={`shrink-0 rounded-full px-3 py-2 text-xs font-bold transition ${selectedCategory === category ? "bg-emerald-800 text-white" : "bg-slate-100 text-slate-600 hover:bg-emerald-50"}`}>{category}</button>)}
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
                {visibleFrames.map((frame) => <button key={frame.id} type="button" onClick={() => { setSelectedFrameId(frame.id); trackStudioEvent("frame_select", { frame_id: frame.id, frame_category: frame.category }); }} aria-pressed={selectedFrameId === frame.id} className={`rounded-2xl border p-3 text-left transition ${selectedFrameId === frame.id ? "border-emerald-700 bg-emerald-50 ring-2 ring-emerald-100" : "border-slate-200 hover:border-emerald-300"}`}>
                  <span className="mb-2 flex aspect-[4/5] flex-col items-center justify-center rounded-lg bg-[#0B6B3A] px-2 text-center text-white"><span className="text-[9px] font-bold tracking-widest text-emerald-100">{frame.category.toUpperCase()}</span><strong className="mt-3 text-xs font-black" style={{ color: frame.accent }}>{frame.bnTitle}</strong><span className="mt-1 text-[8px]">{frame.tagline}</span><span className="mt-5 text-sm font-black">AGRIVA</span><span className="text-[8px]">AGRIVA.com.bd</span></span>
                  <span className="block text-xs font-bold text-slate-800">{frame.name}</span><span className="mt-1 block text-[10px] text-slate-500">{frame.category}</span>
                </button>)}
              </div>
            </div>

            <div className="rounded-3xl border border-emerald-100 bg-white p-5 shadow-sm">
              <h3 className="mb-4 font-extrabold">2. Upload your photograph</h3>
              <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={onFileChange} className="sr-only" />
              <button type="button" onClick={() => fileInputRef.current?.click()} className="flex min-h-24 w-full items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/60 p-4 text-left transition hover:bg-emerald-50"><span className="grid h-11 w-11 place-items-center rounded-xl bg-white text-emerald-800 shadow-sm"><ImagePlus size={22} /></span><span><strong className="block text-sm text-emerald-950">{photoName || "Choose a photo"}</strong><span className="mt-1 block text-xs text-slate-500">JPG, PNG or WEBP · Up to 12 MB</span></span><Upload className="ml-auto text-emerald-700" size={18} /></button>
              {photoUrl && <p className="mt-2 truncate text-xs text-emerald-700">✓ Photo loaded locally in your browser.</p>}
              <div className="mt-5 border-t border-slate-100 pt-5">
                <h4 className="mb-3 text-sm font-extrabold text-slate-800">Optional identity details</h4>
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs font-semibold text-slate-600">Name<input value={personal.name} onChange={(e) => setPersonal((p) => ({ ...p, name: e.target.value }))} maxLength={35} placeholder="Your name" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal" /></label>
                  <label className="text-xs font-semibold text-slate-600">District<input value={personal.district} onChange={(e) => setPersonal((p) => ({ ...p, district: e.target.value }))} maxLength={30} placeholder="e.g. Dinajpur" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal" /></label>
                  <label className="text-xs font-semibold text-slate-600">Upazila<input value={personal.upazila} onChange={(e) => setPersonal((p) => ({ ...p, upazila: e.target.value }))} maxLength={30} placeholder="Your upazila" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal" /></label>
                  <label className="col-span-2 text-xs font-semibold text-slate-600">Profession / identity<input value={personal.identity} onChange={(e) => setPersonal((p) => ({ ...p, identity: e.target.value }))} maxLength={40} placeholder="e.g. Proud Farmer" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal" /></label>
                  <label className="col-span-2 text-xs font-semibold text-slate-600">Short personal message<input value={personal.message} onChange={(e) => setPersonal((p) => ({ ...p, message: e.target.value }))} maxLength={55} placeholder="A message from you (optional)" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal" /></label>
                </div>
                <p className="mt-2 text-[11px] text-slate-500">These details are optional and are added to the exported image. Your photo stays in this browser.</p>
              </div>
              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between"><label htmlFor="photo-zoom" className="text-sm font-bold text-slate-700">Adjust zoom</label><span className="text-xs tabular-nums text-slate-500">{zoom.toFixed(1)}×</span></div>
                <div className="flex items-center gap-3"><ZoomOut size={17} className="text-slate-400" /><input id="photo-zoom" type="range" min="1" max="3" step="0.05" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} className="w-full accent-emerald-700" /><ZoomIn size={17} className="text-slate-400" /></div>
                <button type="button" onClick={resetPhoto} className="mt-3 text-xs font-bold text-emerald-800 underline underline-offset-4">Reset position & zoom</button>
              </div>
            </div>

            <div className="rounded-3xl border border-emerald-100 bg-white p-5 shadow-sm">
              <h3 className="mb-4 font-extrabold">3. Download & share</h3>
              <div className="mb-4 flex gap-2">
                <button type="button" onClick={() => setFormat("png")} aria-pressed={format === "png"} className={`rounded-lg px-4 py-2 text-xs font-bold ${format === "png" ? "bg-emerald-800 text-white" : "bg-slate-100 text-slate-600"}`}>PNG</button>
                <button type="button" onClick={() => setFormat("jpeg")} aria-pressed={format === "jpeg"} className={`rounded-lg px-4 py-2 text-xs font-bold ${format === "jpeg" ? "bg-emerald-800 text-white" : "bg-slate-100 text-slate-600"}`}>JPG</button>
              </div>
              <button type="button" onClick={download} disabled={busy || !photoUrl} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-3 font-extrabold text-white transition hover:bg-emerald-950 disabled:cursor-not-allowed disabled:opacity-45"><Download size={18} />{busy ? "Preparing image…" : "DOWNLOAD IMAGE"}</button>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button type="button" onClick={shareFacebook} className="rounded-xl border border-slate-200 px-3 py-3 text-xs font-bold text-slate-700 transition hover:bg-slate-50">Facebook</button>
                <button type="button" onClick={shareDesign} className="rounded-xl border border-slate-200 px-3 py-3 text-xs font-bold text-slate-700 transition hover:bg-slate-50"><Share2 size={14} className="mr-1 inline" />Share image</button>
                <button type="button" onClick={() => { trackStudioEvent("photo_frame_share", { method: "whatsapp", frame_id: selectedFrame.id }); window.open("https://wa.me/?text=" + encodeURIComponent("Create your own free agriculture photo frame with AGRIVA: https://agriva.com.bd/photo-frame-maker"), "_blank", "noopener,noreferrer"); }} className="rounded-xl border border-slate-200 px-3 py-3 text-xs font-bold text-slate-700 transition hover:bg-slate-50">WhatsApp</button>
                <button type="button" onClick={copyLink} className="rounded-xl border border-slate-200 px-3 py-3 text-xs font-bold text-slate-700 transition hover:bg-slate-50"><Link2 size={14} className="mr-1 inline" />Copy link</button>
                <button type="button" onClick={() => { trackStudioEvent("share_caption_copy", { language: "bn", frame_id: selectedFrame.id }); copyCaption(shareCaption); }} className="rounded-xl border border-[#F4B400] bg-amber-50 px-3 py-3 text-xs font-bold text-emerald-950 transition hover:bg-amber-100">বাংলা ক্যাপশন কপি</button>
                <button type="button" onClick={() => { trackStudioEvent("share_caption_copy", { language: "en", frame_id: selectedFrame.id }); copyCaption(englishCaption); }} className="rounded-xl border border-[#F4B400] bg-amber-50 px-3 py-3 text-xs font-bold text-emerald-950 transition hover:bg-amber-100">Copy English caption</button>
              </div>
              {message && <p role="status" aria-live="polite" className="mt-4 rounded-xl bg-emerald-50 p-3 text-xs leading-6 text-emerald-900">{message}</p>}
              <p className="mt-4 text-xs leading-6 text-slate-500">আপনার তৈরি ডিজাইনটি Facebook-এ শেয়ার করুন এবং অন্যদেরও AGRIVA Creative Studio ব্যবহার করতে উৎসাহিত করুন।</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-8 sm:px-6">
        <div className="rounded-3xl border border-emerald-100 bg-white p-6 sm:p-8">
          <h2 className="text-2xl font-black text-slate-900">Frequently asked questions</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            {[
              ["What is AGRIVA Creative Studio?", "A free browser-based agriculture photo frame maker for creating branded social media designs with your own photographs."],
              ["Is AGRIVA Creative Studio free?", "Yes. You can use the photo-frame editor without creating an account."],
              ["Can I use my own farming photographs?", "Yes. Upload a JPG, PNG or WEBP image from your device. Image editing happens locally in your browser."],
              ["How do I create a Facebook post?", "Choose a frame, upload your photo, adjust the crop, download the image and attach it to your Facebook post."],
              ["Can nursery owners promote their plants?", "Yes. Choose a Plant Market frame and upload a photograph of your plants or nursery."],
              ["How can I download my design?", "Choose PNG or JPG and select Download Image. The finished design is exported at the selected dimensions."],
              ["Can I share on WhatsApp?", "Yes. Use Share image on supported devices or open WhatsApp sharing and attach your downloaded design."],
              ["What frame categories are available?", "Choose from 18 identity frames across Farmers, Harvest, Gardening & Nature, Agriculture Business, and Education & Innovation."],
              ["Are my photographs uploaded to AGRIVA?", "No. This editor processes your selected photograph locally in your browser and does not send it to AGRIVA servers."],
              ["Does it work on mobile phones?", "Yes. The editor is responsive and works in modern mobile and desktop browsers."],
            ].map(([question, answer]) => <details key={question} open className="rounded-xl border border-emerald-100 p-4" onToggle={(event) => { if (event.currentTarget.open) trackStudioEvent("faq_open", { faq_question: question }); }}><summary className="cursor-pointer list-none font-bold text-emerald-900">{question}</summary><p className="mt-2 text-sm leading-7 text-slate-600">{answer}</p></details>)}
          </div>
        </div>
      </section>
    </main>
  );
}
