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
};

const FRAMES: Frame[] = [
  { id: "harvest-gold", name: "Golden Harvest", category: "Sell Harvest", label: "MY HARVEST", accent: "#e3ad35", tagline: "GROWN WITH CARE" },
  { id: "farmer-pride", name: "Farmer Pride", category: "Farmer Frame", label: "PROUD TO GROW", accent: "#e3ad35", tagline: "THE HANDS THAT FEED US" },
  { id: "green-life", name: "Green Life", category: "AGRIVA Agriculture", label: "GROWING LIFE", accent: "#65bd79", tagline: "A GREENER TOMORROW" },
  { id: "plant-love", name: "Plant Love", category: "Plant Market", label: "PLANTS MAKE LIFE", accent: "#83bd70", tagline: "BEAUTIFUL" },
  { id: "seedling", name: "Seed & Soil", category: "Seeds & Gardening", label: "FROM SEED TO LIFE", accent: "#e3ad35", tagline: "GROW SOMETHING GOOD" },
  { id: "smart-farm", name: "Smart Farming", category: "Smart Farming", label: "FARM SMARTER", accent: "#65bd79", tagline: "INNOVATION IN AGRICULTURE" },
  { id: "natural", name: "Pure & Natural", category: "Organic & Natural", label: "PURELY NATURAL", accent: "#e3ad35", tagline: "GOOD FOR YOU, GOOD FOR EARTH" },
  { id: "learn", name: "Learn & Grow", category: "Agriculture Learning", label: "LEARN • GROW • SHARE", accent: "#65bd79", tagline: "KNOWLEDGE FOR EVERY GROWER" },
  { id: "premium", name: "AGRIVA Signature", category: "AGRIVA Premium", label: "GROWING TOGETHER", accent: "#e3ad35", tagline: "GROWING LIFE. SHAPING THE FUTURE." },
];

const CATEGORIES = ["All Frames", ...Array.from(new Set(FRAMES.map((frame) => frame.category)))];
const OUTPUTS = [
  { id: "portrait", label: "Portrait", width: 1080, height: 1350, ratio: "4:5" },
  { id: "square", label: "Square", width: 1080, height: 1080, ratio: "1:1" },
  { id: "story", label: "Story", width: 1080, height: 1920, ratio: "9:16" },
  { id: "landscape", label: "Landscape", width: 1200, height: 630, ratio: "1200:630" },
] as const;

type OutputId = (typeof OUTPUTS)[number]["id"];

function drawArtwork(
  canvas: HTMLCanvasElement,
  photo: HTMLImageElement | null,
  logo: HTMLImageElement | null,
  frame: Frame,
  zoom: number,
  offset: { x: number; y: number },
  output: (typeof OUTPUTS)[number],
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
  const footerHeight = Math.round(206 * scale);
  const headerHeight = Math.round(118 * scale);
  ctx.fillStyle = "rgba(7, 48, 30, 0.86)";
  ctx.fillRect(0, 0, width, headerHeight);
  ctx.fillStyle = frame.accent;
  ctx.fillRect(Math.round(48 * scale), Math.round(38 * scale), Math.round(8 * scale), Math.round(46 * scale));
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 ${Math.round(31 * scale)}px system-ui, sans-serif`;
  ctx.fillText(frame.category.toUpperCase(), Math.round(78 * scale), Math.round(68 * scale), width - Math.round(130 * scale));

  ctx.fillStyle = "rgba(7, 48, 30, 0.94)";
  ctx.fillRect(0, height - footerHeight, width, footerHeight);
  ctx.fillStyle = frame.accent;
  ctx.fillRect(0, height - footerHeight, width, Math.max(5, Math.round(7 * scale)));
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 ${Math.round(48 * scale)}px system-ui, sans-serif`;
  ctx.fillText(frame.label, Math.round(58 * scale), height - Math.round(124 * scale), width - Math.round(116 * scale));
  ctx.fillStyle = "#e8f1e8";
  ctx.font = `600 ${Math.round(23 * scale)}px system-ui, sans-serif`;
  ctx.fillText(frame.tagline, Math.round(60 * scale), height - Math.round(83 * scale), width - Math.round(120 * scale));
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

  const selectedFrame = FRAMES.find((frame) => frame.id === selectedFrameId) ?? FRAMES[0];
  const output = OUTPUTS.find((item) => item.id === outputId) ?? OUTPUTS[0];
  const visibleFrames = useMemo(
    () => selectedCategory === "All Frames" ? FRAMES : FRAMES.filter((frame) => frame.category === selectedCategory),
    [selectedCategory],
  );

  useEffect(() => {
    const logo = new Image();
    logo.onload = () => {
      logoRef.current = logo;
      setLogoReady(true);
    };
    logo.src = "/branding/agriva-agriculture-brand-logo.svg";
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) drawArtwork(canvas, photoRef.current, logoRef.current, selectedFrame, zoom, offset, output);
  }, [selectedFrame, zoom, offset, output, photoUrl, logoReady]);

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
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `agriva-creative-studio-${selectedFrame.id}.${format === "png" ? "png" : "jpg"}`;
      link.click();
      URL.revokeObjectURL(url);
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
      const file = new File([blob], "agriva-creative.png", { type: "image/png" });
      if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
        await navigator.share({ title: "My AGRIVA Creative", text: "Create your own free agriculture photo frame with AGRIVA.", files: [file] });
        setMessage("Share sheet opened. Choose your app to share the image.");
      } else {
        await navigator.clipboard.writeText("Create your own free agriculture photo frame: https://agriva.com.bd/creative-studio");
        setMessage("Studio link copied. Download your design and attach it in your social post.");
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setMessage("Sharing is unavailable here. Download the image and share it from your gallery.");
    }
  };

  const shareFacebook = () => {
    window.open("https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent("https://agriva.com.bd/creative-studio"), "_blank", "noopener,noreferrer");
    setMessage("Facebook share opened. Download your design and attach the image to your post.");
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText("https://agriva.com.bd/creative-studio");
      setMessage("AGRIVA Creative Studio link copied.");
    } catch {
      setMessage("Copy is unavailable in this browser. Use https://agriva.com.bd/creative-studio");
    }
  };

  const resetPhoto = () => { setZoom(1); setOffset({ x: 0, y: 0 }); };

  return (
    <main className="min-h-screen bg-[#f5f8f3] pb-16 text-slate-900">
      <section className="relative overflow-hidden bg-[#0b4f32] px-4 py-12 text-white sm:py-16">
        <div className="mx-auto max-w-7xl">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-100"><Sparkles size={15} /> Free agriculture design tool</p>
          <div className="grid items-center gap-8 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <h1 className="max-w-3xl text-3xl font-black leading-tight tracking-tight sm:text-5xl">Free Agriculture Photo Frame Maker – AGRIVA Creative Studio</h1>
              <p className="mt-5 max-w-2xl text-base leading-8 text-emerald-50 sm:text-lg">Create Beautiful Agricultural Designs with Your Photos.</p>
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
              <p className="pt-3 text-center text-xs font-semibold text-emerald-50">A little more green in every share.</p>
            </div>
          </div>
        </div>
      </section>

      <section id="studio-editor" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-xs font-extrabold uppercase tracking-[0.2em] text-emerald-700">Your creative workspace</p><h2 className="mt-2 text-2xl font-black sm:text-3xl">Create your AGRIVA design</h2><p className="mt-2 text-sm text-slate-600">Choose a frame, upload your photo, adjust and download.</p></div>
          <span className="rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-900">100% free · No account needed</span>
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
                {visibleFrames.map((frame) => <button key={frame.id} type="button" onClick={() => setSelectedFrameId(frame.id)} aria-pressed={selectedFrameId === frame.id} className={`rounded-2xl border p-3 text-left transition ${selectedFrameId === frame.id ? "border-emerald-700 bg-emerald-50 ring-2 ring-emerald-100" : "border-slate-200 hover:border-emerald-300"}`}>
                  <span className="mb-2 flex aspect-[4/5] flex-col items-center justify-center rounded-lg bg-[#0b4f32] px-2 text-center text-white"><span className="text-[9px] font-bold tracking-widest text-emerald-100">{frame.category.toUpperCase()}</span><strong className="mt-3 text-xs font-black" style={{ color: frame.accent }}>{frame.label}</strong><span className="mt-1 text-[8px]">{frame.tagline}</span><span className="mt-5 text-sm font-black">AGRIVA</span></span>
                  <span className="block text-xs font-bold text-slate-800">{frame.name}</span><span className="mt-1 block text-[10px] text-slate-500">{frame.category}</span>
                </button>)}
              </div>
            </div>

            <div className="rounded-3xl border border-emerald-100 bg-white p-5 shadow-sm">
              <h3 className="mb-4 font-extrabold">2. Upload your photograph</h3>
              <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={onFileChange} className="sr-only" />
              <button type="button" onClick={() => fileInputRef.current?.click()} className="flex min-h-24 w-full items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/60 p-4 text-left transition hover:bg-emerald-50"><span className="grid h-11 w-11 place-items-center rounded-xl bg-white text-emerald-800 shadow-sm"><ImagePlus size={22} /></span><span><strong className="block text-sm text-emerald-950">{photoName || "Choose a photo"}</strong><span className="mt-1 block text-xs text-slate-500">JPG, PNG or WEBP · Up to 12 MB</span></span><Upload className="ml-auto text-emerald-700" size={18} /></button>
              {photoUrl && <p className="mt-2 truncate text-xs text-emerald-700">✓ Photo loaded locally in your browser.</p>}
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
                <button type="button" onClick={() => { window.open("https://wa.me/?text=" + encodeURIComponent("Create your own free agriculture photo frame with AGRIVA: https://agriva.com.bd/creative-studio"), "_blank", "noopener,noreferrer"); }} className="rounded-xl border border-slate-200 px-3 py-3 text-xs font-bold text-slate-700 transition hover:bg-slate-50">WhatsApp</button>
                <button type="button" onClick={copyLink} className="rounded-xl border border-slate-200 px-3 py-3 text-xs font-bold text-slate-700 transition hover:bg-slate-50"><Link2 size={14} className="mr-1 inline" />Copy link</button>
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
              ["What frame categories are available?", "Choose from agriculture, farmer, harvest, plant market, seeds and gardening, smart farming, organic, learning and premium frames."],\n              ["Are my photographs uploaded to AGRIVA?", "No. This editor processes your selected photograph locally in your browser and does not send it to AGRIVA servers."],\n              ["Does it work on mobile phones?", "Yes. The editor is responsive and works in modern mobile and desktop browsers."],
            ].map(([question, answer]) => <article key={question}><h3 className="font-bold text-emerald-900">{question}</h3><p className="mt-2 text-sm leading-7 text-slate-600">{answer}</p></article>)}
          </div>
        </div>
      </section>
    </main>
  );
}
