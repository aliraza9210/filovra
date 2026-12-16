import { useState, useEffect, useRef, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload,
  Download,
  Trash2,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  FileText,
  Image as ImageIcon,
  Copy,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  Sliders,
  Scissors,
  Layers,
  ArrowRight,
  Info,
  ShieldCheck,
  Palette,
} from 'lucide-react';
import QRCode from 'qrcode';
import toast from 'react-hot-toast';
import { PDF_CATEGORIES } from '../data/toolsRegistry';
import useThemeStore from '../store/themeStore';

// ─── AI Background Removal & Replacement (client-side WASM) ─────────────────
let _removeBackgroundLib = null;
async function loadRemoveBgLib() {
  if (!_removeBackgroundLib) {
    const mod = await import('@imgly/background-removal');
    _removeBackgroundLib = mod.removeBackground;
  }
  return _removeBackgroundLib;
}

// Document-level AI/NLP tools routed to /api/process/ai/:toolId
const DOC_AI_TOOLS = [
  'ai-pdf-summarizer',
  'translate-pdf',
  'pdf-to-markdown',
  'ask-pdf',
  'key-points',
  'study-questions',
  'outline',
  'translate-document',
  'summarize-pdf',
];

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export default function ToolWorkspaceRunner({ tool }) {
  const theme = useThemeStore((s) => s.theme);
  const isLight = theme === 'light';
  const [files, setFiles] = useState([]);
  const [options, setOptions] = useState({
    format: 'webp',
    quality: 85,
    width: '',
    height: '',
    fit: 'inside',
    maintainAspectRatio: true,
    angle: 90,
    flipH: false,
    flipV: false,
    text: '',
    fontSize: 28,
    color: '#ffffff',
    opacity: 0.5,
    grayscale: false,
    blur: 0,
    sharpen: 0,
    brightness: 1.0,
    contrast: 1.0,
    password: '',
    splitMode: 'range',
    ranges: '1',
    question: '',
    targetLanguage: 'es',
    qrText: 'https://filovra.dev',
    qrSize: 320,
    qrDark: '#000000',
    qrLight: '#ffffff',
    placeholderWidth: 600,
    placeholderHeight: 400,
    placeholderBg: '#23232B',
    placeholderText: 'Filovra Placeholder',
    placeholderColor: '#D4AF37',
    tolerance: 28,
    targetColor: '',
    useAutoBg: true,
    strength: 3,
    scale: 2,
    blurRadius: 12,
    saturation: 1.18,
    smoothness: 0,
    dpi: 150,
    signerName: '',
    signPosition: 'bottom-right',
    signPage: '',
    scanGrayscale: true,
    flattenForm: false,
    formValues: {},
    mergeDirection: 'horizontal',
    collageColumns: 2,
    canvasGap: 10,
    canvasBg: '#ffffff',
    memeTopText: '',
    memeBottomText: '',
    memeFontSize: 0,
    sigPosition: 'bottom-right',
    sigScale: 25,
    sigOpacity: 1,
    regionX: 40,
    regionY: 40,
    regionWidth: 20,
    regionHeight: 20,
    editPage: 1,
    editText: '',
    coverColor: 'white',
  });

  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);

  // Background replacement controls (for change-background)
  const [changeBgMode, setChangeBgMode] = useState('color'); // 'color' | 'image'
  const [changeBgColor, setChangeBgColor] = useState('#ffffff');
  const [bgImageFile, setBgImageFile] = useState(null);
  const [bgImagePreview, setBgImagePreview] = useState(null);

  // PDF form fields (for pdf-forms two-step flow)
  const [formFields, setFormFields] = useState(null);
  const [formFieldsLoading, setFormFieldsLoading] = useState(false);

  // Canvas editor controls (drawing-on-image / generate-signature)
  const [brushColor, setBrushColor] = useState('#e63946');
  const [brushSize, setBrushSize] = useState(6);
  const drawCanvasRef = useRef(null);
  const drawStateRef = useRef({ drawing: false, lastX: 0, lastY: 0, image: null });
  const sigCanvasRef = useRef(null);
  const sigStrokesRef = useRef([]);
  const sigStateRef = useRef({ drawing: false, current: null });

  const canvasRef = useRef(null);
  const apiBase = import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace(/\/$/, '') : '';
  const isMultiple = ['bulk-compress', 'merge-pdf', 'jpg-to-pdf', 'images-to-pdf', 'compare-pdf', 'merge-photos', 'photo-collage', 'scan-to-pdf'].includes(tool.id);
  const isGenerator = ['qr-code-generator', 'placeholder-image', 'generate-signature'].includes(tool.id);
  const isTextTool = ['text-to-pdf', 'ai-pdf-summarizer', 'translate-pdf', 'pdf-to-markdown', 'ask-pdf'].includes(tool.id);

  // Set default format based on tool
  useEffect(() => {
    if (tool.id === 'jpg-to-png' || tool.id === 'svg-to-png') setOptions((o) => ({ ...o, format: 'png' }));
    else if (tool.id === 'png-to-jpg' || tool.id === 'heic-to-jpg' || tool.id === 'avif-to-jpg' || tool.id === 'gif-to-jpg' || tool.id === 'tiff-to-jpg') setOptions((o) => ({ ...o, format: 'jpg' }));
    else if (tool.id === 'webp-converter') setOptions((o) => ({ ...o, format: 'webp' }));
    else if (tool.id === 'image-to-ico') setOptions((o) => ({ ...o, format: 'ico' }));
  }, [tool.id]);

  // Dropzone setup
  const onDrop = useCallback((acceptedFiles) => {
    if (!acceptedFiles || acceptedFiles.length === 0) return;

    setError(null);
    const newFiles = acceptedFiles.map((file) => ({
      file,
      name: file.name,
      size: file.size,
      type: file.type,
      preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
    }));

    if (isMultiple) {
      setFiles((prev) => [...prev, ...newFiles]);
    } else {
      setFiles(newFiles.slice(0, 1));
    }
  }, [isMultiple]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: isMultiple,
    maxSize: 35 * 1024 * 1024,
  });

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    if (files.length <= 1) setResult(null);
  };

  const resetAll = () => {
    setFiles([]);
    setResult(null);
    setError(null);
    setProgress(0);
    setFormFields(null);
    setBgImageFile(null);
    if (bgImagePreview) {
      try {
        URL.revokeObjectURL(bgImagePreview);
      } catch (_) {}
    }
    setBgImagePreview(null);
  };

  // QR Code Generation
  const generateQRCode = useCallback(async () => {
    if (tool.id !== 'qr-code-generator' || !canvasRef.current) return;
    try {
      await QRCode.toCanvas(canvasRef.current, options.qrText || 'Filovra', {
        width: options.qrSize,
        margin: 2,
        color: {
          dark: options.qrDark,
          light: options.qrLight,
        },
      });
    } catch (err) {
      console.warn('QR render error:', err);
    }
  }, [tool.id, options.qrText, options.qrSize, options.qrDark, options.qrLight]);

  // Placeholder Generator
  const generatePlaceholder = useCallback(() => {
    if (tool.id !== 'placeholder-image' || !canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = parseInt(options.placeholderWidth, 10) || 600;
    canvas.height = parseInt(options.placeholderHeight, 10) || 400;
    const ctx = canvas.getContext('2d');

    // Background
    ctx.fillStyle = options.placeholderBg || '#23232B';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Text
    ctx.fillStyle = options.placeholderColor || '#D4AF37';
    ctx.font = `bold ${Math.max(16, Math.floor(canvas.width / 18))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      options.placeholderText || `${canvas.width} × ${canvas.height}`,
      canvas.width / 2,
      canvas.height / 2
    );
  }, [tool.id, options.placeholderWidth, options.placeholderHeight, options.placeholderBg, options.placeholderText, options.placeholderColor]);

  useEffect(() => {
    if (tool.id === 'qr-code-generator') generateQRCode();
    else if (tool.id === 'placeholder-image') generatePlaceholder();
  }, [tool.id, generateQRCode, generatePlaceholder]);

  // Client-Side Base64 encoder
  useEffect(() => {
    if (tool.id === 'base64-encode' && files.length > 0) {
      const reader = new FileReader();
      reader.onload = () => {
        setResult({
          base64: reader.result,
          originalName: files[0].name,
          size: files[0].size,
        });
      };
      reader.readAsDataURL(files[0].file);
    }
  }, [tool.id, files]);

  // PDF Forms: fetch the fillable field list as soon as a PDF is selected
  useEffect(() => {
    if (tool.id !== 'pdf-forms' || files.length === 0) return;
    let cancelled = false;
    (async () => {
      setFormFieldsLoading(true);
      try {
        const fd = new FormData();
        fd.append('file', files[0].file);
        fd.append('action', 'list');
        const res = await fetch(`${apiBase}/api/process/pdf/pdf-forms`, { method: 'POST', body: fd });
        const data = await res.json();
        if (!cancelled) {
          if (res.ok && data.success) {
            setFormFields(data.data?.fields || []);
            const initial = {};
            (data.data?.fields || []).forEach((f) => {
              if (f.type === 'textfield') initial[f.name] = f.value || '';
              else if (f.type === 'checkbox') initial[f.name] = Boolean(f.value);
              else if (Array.isArray(f.value)) initial[f.name] = f.value[0] || '';
              else initial[f.name] = f.value || '';
            });
            setOptions((o) => ({ ...o, formValues: initial }));
          } else {
            setFormFields([]);
            setError(data.message || 'Could not read form fields from this PDF.');
          }
        }
      } catch (err) {
        if (!cancelled) {
          setFormFields([]);
          setError(`Could not read form fields: ${err.message}`);
        }
      } finally {
        if (!cancelled) setFormFieldsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool.id, files]);

  // ─── Client-Side AI Background Removal & Replacement ───────────────────────
  const AI_BG_TOOLS = ['remove-background', 'transparent-png', 'remove-white-bg', 'change-background'];

  const handleAiRemoveBackground = useCallback(async () => {
    if (!files[0]) return;

    if (tool.id === 'change-background' && changeBgMode === 'image' && !bgImageFile) {
      toast.error('Please choose or upload a background image first, or switch to Color mode.');
      return;
    }

    setError(null);
    setProcessing(true);
    setProgress(10);

    try {
      toast(
        tool.id === 'change-background'
          ? 'Loading AI model… isolating subject to apply new background.'
          : 'Loading AI model… this may take a few seconds on first use.',
        { icon: <Sparkles className="w-4 h-4" style={{ color: 'var(--accent-electric)' }} />, duration: 4000 }
      );

      const removeBg = await loadRemoveBgLib();
      setProgress(30);

      const progressInterval = setInterval(() => {
        setProgress((p) => (p < 85 ? p + 7 : p));
      }, 500);

      // The library accepts a Blob/File directly
      // publicPath defaults to the official CDN — no config needed
      const cutoutBlob = await removeBg(files[0].file, {
        debug: false,
        model: 'medium',
      });

      clearInterval(progressInterval);
      setProgress(88);

      let finalBlob = cutoutBlob;
      let outputFilename = `${files[0].name.replace(/\.[^.]+$/, '')}_nobg.png`;

      // If change-background tool, composite onto chosen background (color or image)
      if (tool.id === 'change-background') {
        setProgress(92);
        const cutoutImg = await new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error('Failed to load isolated subject image.'));
          img.src = URL.createObjectURL(cutoutBlob);
        });

        const canvas = document.createElement('canvas');
        const width = cutoutImg.naturalWidth || cutoutImg.width;
        const height = cutoutImg.naturalHeight || cutoutImg.height;
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        if (changeBgMode === 'color') {
          // Fill chosen background color
          ctx.fillStyle = changeBgColor || '#ffffff';
          ctx.fillRect(0, 0, width, height);
          // Draw isolated subject on top
          ctx.drawImage(cutoutImg, 0, 0, width, height);
        } else if (changeBgMode === 'image' && bgImagePreview) {
          const bgImg = await new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error('Failed to load background backdrop image.'));
            img.src = bgImagePreview;
          });

          // Draw background with cover fit (centers and nicely scales to fill canvas)
          const canvasRatio = width / height;
          const bgRatio = bgImg.naturalWidth / bgImg.naturalHeight;
          let drawW = width;
          let drawH = height;
          let drawX = 0;
          let drawY = 0;

          if (bgRatio > canvasRatio) {
            drawH = height;
            drawW = height * bgRatio;
            drawX = (width - drawW) / 2;
            drawY = 0;
          } else {
            drawW = width;
            drawH = width / bgRatio;
            drawX = 0;
            drawY = (height - drawH) / 2;
          }

          ctx.drawImage(bgImg, drawX, drawY, drawW, drawH);
          // Draw isolated subject on top
          ctx.drawImage(cutoutImg, 0, 0, width, height);
        }

        try {
          URL.revokeObjectURL(cutoutImg.src);
        } catch (_) {}

        finalBlob = await new Promise((resolve) => {
          canvas.toBlob(resolve, 'image/png');
        });

        outputFilename = `${files[0].name.replace(/\.[^.]+$/, '')}_bg_changed.png`;
      }

      setProgress(100);
      const url = URL.createObjectURL(finalBlob);

      // Build a synthetic result compatible with the existing result display UI
      setResult({
        file: {
          filename: outputFilename,
          size: finalBlob.size,
          mimeType: 'image/png',
          // Use the blob URL directly (no server upload needed)
          downloadUrl: url,
          token: null,
          _isBlobUrl: true,
        },
      });

      toast.success(
        tool.id === 'change-background'
          ? 'Background replaced successfully!'
          : 'Background removed successfully!'
      );
    } catch (err) {
      console.error('AI BG processing error:', err);
      setError(`AI background processing failed: ${err.message}. Try a different image or refresh the page.`);
      toast.error('Background processing failed.');
    } finally {
      setProcessing(false);
    }
  }, [files, tool.id, changeBgMode, changeBgColor, bgImageFile, bgImagePreview]);

  // ─── Client-Side Canvas Tools ─────────────────────────────────────────────
  const CANVAS_TOOLS = ['merge-photos', 'photo-collage', 'meme-generator', 'merge-photo-signature', 'drawing-on-image'];

  const loadImageEl = (src) =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to load an image.'));
      img.src = src;
    });

  const canvasToResult = (canvas, filename, mimeType = 'image/png') =>
    new Promise((resolve) => {
      canvas.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        setResult({
          file: {
            filename,
            size: blob.size,
            mimeType,
            downloadUrl: url,
            token: null,
            _isBlobUrl: true,
          },
        });
        resolve();
      }, mimeType);
    });

  const handleCanvasTool = async () => {
    setError(null);
    setProcessing(true);
    setProgress(20);
    try {
      const baseName = (files[0]?.name || 'image').replace(/\.[^.]+$/, '');
      const gap = Math.max(0, Math.min(200, parseInt(options.canvasGap, 10) || 0));
      const bg = options.canvasBg || '#ffffff';

      if (tool.id === 'merge-photos') {
        if (files.length < 2) throw new Error('Please select at least 2 photos to merge.');
        const imgs = [];
        for (const f of files) imgs.push(await loadImageEl(f.preview));
        setProgress(50);
        const horizontal = options.mergeDirection !== 'vertical';
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (horizontal) {
          const targetH = Math.min(1600, Math.max(...imgs.map((i) => i.naturalHeight)));
          const scaled = imgs.map((i) => ({ img: i, w: Math.round((i.naturalWidth / i.naturalHeight) * targetH), h: targetH }));
          canvas.width = Math.min(6000, scaled.reduce((s, x) => s + x.w, 0) + gap * (scaled.length - 1));
          canvas.height = targetH;
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          let x = 0;
          for (const s of scaled) {
            ctx.drawImage(s.img, x, 0, s.w, s.h);
            x += s.w + gap;
          }
        } else {
          const targetW = Math.min(1600, Math.max(...imgs.map((i) => i.naturalWidth)));
          const scaled = imgs.map((i) => ({ img: i, w: targetW, h: Math.round((i.naturalHeight / i.naturalWidth) * targetW) }));
          canvas.width = targetW;
          canvas.height = Math.min(6000, scaled.reduce((s, x) => s + x.h, 0) + gap * (scaled.length - 1));
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          let y = 0;
          for (const s of scaled) {
            ctx.drawImage(s.img, 0, y, s.w, s.h);
            y += s.h + gap;
          }
        }
        await canvasToResult(canvas, `${baseName}_merged.png`);
      } else if (tool.id === 'photo-collage') {
        if (files.length < 2) throw new Error('Please select at least 2 photos for a collage.');
        const imgs = [];
        for (const f of files) imgs.push(await loadImageEl(f.preview));
        setProgress(50);
        const cols = Math.max(1, Math.min(6, parseInt(options.collageColumns, 10) || 2));
        const rows = Math.ceil(imgs.length / cols);
        const cell = 600;
        const canvas = document.createElement('canvas');
        canvas.width = cols * cell + gap * (cols + 1);
        canvas.height = rows * cell + gap * (rows + 1);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        imgs.forEach((img, idx) => {
          const cx = gap + (idx % cols) * (cell + gap);
          const cy = gap + Math.floor(idx / cols) * (cell + gap);
          // cover-crop into the cell
          const scale = Math.max(cell / img.naturalWidth, cell / img.naturalHeight);
          const dw = img.naturalWidth * scale;
          const dh = img.naturalHeight * scale;
          ctx.save();
          ctx.beginPath();
          ctx.rect(cx, cy, cell, cell);
          ctx.clip();
          ctx.drawImage(img, cx + (cell - dw) / 2, cy + (cell - dh) / 2, dw, dh);
          ctx.restore();
        });
        await canvasToResult(canvas, `${baseName}_collage.png`);
      } else if (tool.id === 'meme-generator') {
        if (!files[0]) throw new Error('Please upload an image first.');
        const img = await loadImageEl(files[0].preview);
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const fontSize = parseInt(options.memeFontSize, 10) > 0
          ? parseInt(options.memeFontSize, 10)
          : Math.max(20, Math.floor(canvas.width / 10));
        ctx.font = `bold ${fontSize}px Impact, "Arial Black", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = Math.max(2, Math.floor(fontSize / 8));
        ctx.lineJoin = 'round';
        const wrap = (text) => {
          const words = String(text || '').toUpperCase().split(/\s+/).filter(Boolean);
          const lines = [];
          let line = '';
          for (const w of words) {
            const test = line ? `${line} ${w}` : w;
            if (ctx.measureText(test).width > canvas.width * 0.92 && line) {
              lines.push(line);
              line = w;
            } else line = test;
          }
          if (line) lines.push(line);
          return lines;
        };
        const topLines = wrap(options.memeTopText);
        topLines.forEach((line, i) => {
          const y = fontSize * 1.15 * (i + 1);
          ctx.strokeText(line, canvas.width / 2, y);
          ctx.fillText(line, canvas.width / 2, y);
        });
        const bottomLines = wrap(options.memeBottomText);
        bottomLines.forEach((line, i) => {
          const y = canvas.height - fontSize * 0.35 - fontSize * 1.15 * (bottomLines.length - 1 - i);
          ctx.strokeText(line, canvas.width / 2, y);
          ctx.fillText(line, canvas.width / 2, y);
        });
        await canvasToResult(canvas, `${baseName}_meme.png`);
      } else if (tool.id === 'merge-photo-signature') {
        if (!files[0]) throw new Error('Please upload a photo first.');
        if (!bgImageFile) throw new Error('Please upload a signature image to merge onto the photo.');
        const photo = await loadImageEl(files[0].preview);
        const sig = await loadImageEl(bgImagePreview);
        const canvas = document.createElement('canvas');
        canvas.width = photo.naturalWidth;
        canvas.height = photo.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(photo, 0, 0);
        const sigW = Math.round((Math.max(5, Math.min(90, parseInt(options.sigScale, 10) || 25)) / 100) * canvas.width);
        const sigH = Math.round((sig.naturalHeight / sig.naturalWidth) * sigW);
        const margin = Math.round(canvas.width * 0.03);
        let x = canvas.width - margin - sigW;
        let y = canvas.height - margin - sigH;
        if (options.sigPosition === 'bottom-left') x = margin;
        else if (options.sigPosition === 'bottom-center') x = (canvas.width - sigW) / 2;
        else if (options.sigPosition === 'top-right') y = margin;
        else if (options.sigPosition === 'top-left') { x = margin; y = margin; }
        ctx.globalAlpha = Math.max(0.1, Math.min(1, parseFloat(options.sigOpacity) || 1));
        ctx.drawImage(sig, x, y, sigW, sigH);
        ctx.globalAlpha = 1;
        await canvasToResult(canvas, `${baseName}_signed.png`);
      } else if (tool.id === 'drawing-on-image') {
        if (!drawCanvasRef.current) throw new Error('Drawing canvas is not ready yet.');
        await canvasToResult(drawCanvasRef.current, `${baseName}_drawn.png`);
      }

      setProgress(100);
      toast.success(`${tool.name} completed successfully!`);
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setProcessing(false);
    }
  };

  // Drawing editor: paint the uploaded image onto the editor canvas
  useEffect(() => {
    if (tool.id !== 'drawing-on-image' || files.length === 0 || !drawCanvasRef.current) return;
    let cancelled = false;
    (async () => {
      try {
        const img = await loadImageEl(files[0].preview);
        if (cancelled || !drawCanvasRef.current) return;
        const canvas = drawCanvasRef.current;
        const maxDim = 2000;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
        canvas.width = Math.round(img.naturalWidth * scale);
        canvas.height = Math.round(img.naturalHeight * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        drawStateRef.current.image = img;
      } catch (_) {}
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool.id, files]);

  const canvasPointerPos = (canvas, e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const onDrawPointerDown = (e) => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const pos = canvasPointerPos(canvas, e);
    drawStateRef.current = { ...drawStateRef.current, drawing: true, lastX: pos.x, lastY: pos.y };
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = brushColor;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, brushSize / 2, 0, Math.PI * 2);
    ctx.fill();
  };

  const onDrawPointerMove = (e) => {
    const canvas = drawCanvasRef.current;
    if (!canvas || !drawStateRef.current.drawing) return;
    const pos = canvasPointerPos(canvas, e);
    const ctx = canvas.getContext('2d');
    ctx.strokeStyle = brushColor;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(drawStateRef.current.lastX, drawStateRef.current.lastY);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    drawStateRef.current.lastX = pos.x;
    drawStateRef.current.lastY = pos.y;
  };

  const onDrawPointerUp = () => {
    drawStateRef.current.drawing = false;
  };

  const clearDrawing = () => {
    const canvas = drawCanvasRef.current;
    const img = drawStateRef.current.image;
    if (!canvas || !img) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  };

  // Signature pad (generate-signature)
  useEffect(() => {
    if (tool.id !== 'generate-signature' || !sigCanvasRef.current) return;
    const canvas = sigCanvasRef.current;
    canvas.width = 800;
    canvas.height = 300;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    sigStrokesRef.current = [];
  }, [tool.id]);

  const onSigPointerDown = (e) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const pos = canvasPointerPos(canvas, e);
    sigStateRef.current = { drawing: true, current: [pos] };
    sigStrokesRef.current.push(sigStateRef.current.current);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = brushColor;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, brushSize / 2, 0, Math.PI * 2);
    ctx.fill();
  };

  const onSigPointerMove = (e) => {
    const canvas = sigCanvasRef.current;
    if (!canvas || !sigStateRef.current.drawing) return;
    const pos = canvasPointerPos(canvas, e);
    const current = sigStateRef.current.current;
    const last = current[current.length - 1];
    current.push(pos);
    const ctx = canvas.getContext('2d');
    ctx.strokeStyle = brushColor;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const onSigPointerUp = () => {
    sigStateRef.current.drawing = false;
  };

  const clearSignature = () => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    sigStrokesRef.current = [];
  };

  const downloadSignatureSvg = () => {
    const strokes = sigStrokesRef.current.filter((s) => s.length > 1);
    if (strokes.length === 0) {
      toast.error('Draw your signature first.');
      return;
    }
    const paths = strokes
      .map((s) => `M ${s.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L ')}`)
      .map((d) => `<path d="${d}" fill="none" stroke="${brushColor}" stroke-width="${brushSize}" stroke-linecap="round" stroke-linejoin="round"/>`)
      .join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 300" width="800" height="300">${paths}</svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const link = document.createElement('a');
    link.download = 'signature_filovra.svg';
    link.href = URL.createObjectURL(blob);
    link.click();
    toast.success('Downloaded signature SVG!');
  };

  // Submit Processing Job
  const handleProcess = async () => {
    setError(null);
    setProcessing(true);
    setProgress(15);

    try {
      const progressTimer = setInterval(() => {
        setProgress((p) => (p < 85 ? p + 15 : p));
      }, 200);

      const formData = new FormData();

      // Append files
      if (tool.id === 'sign-pdf') {
        // PDF first, signature image second — both under 'files' so the
        // server receives them in this order.
        if (files[0]) formData.append('files', files[0].file);
        if (bgImageFile) formData.append('files', bgImageFile);
      } else if (isMultiple) {
        files.forEach((f) => formData.append('files', f.file));
      } else if (files.length > 0) {
        formData.append('file', files[0].file);
      }

      // Append options
      Object.entries(options).forEach(([k, v]) => {
        if (v !== undefined && v !== null) {
          formData.append(k, typeof v === 'object' ? JSON.stringify(v) : v);
        }
      });

      const apiBase = import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace(/\/$/, '') : '';
      let endpoint = '';
      if (tool.id === 'bulk-compress') {
        endpoint = `${apiBase}/api/process/image/bulk-compress`;
      } else if (tool.id === 'image-metadata') {
        endpoint = `${apiBase}/api/process/image/image-metadata`;
      } else if (DOC_AI_TOOLS.includes(tool.id)) {
        endpoint = `${apiBase}/api/process/ai/${tool.id}`;
      } else if (PDF_CATEGORIES.includes(tool.category) || tool.id.includes('pdf')) {
        endpoint = `${apiBase}/api/process/pdf/${tool.id}`;
      } else {
        endpoint = `${apiBase}/api/process/image/${tool.id}`;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000); // 60s timeout

      let res;
      try {
        res = await fetch(endpoint, {
          method: 'POST',
          body: formData,
          signal: controller.signal,
        });
      } catch (fetchErr) {
        if (fetchErr.name === 'AbortError') {
          throw new Error('Request timed out after 60 seconds. Please try again with a smaller file or different settings.');
        }
        throw fetchErr;
      } finally {
        clearTimeout(timeoutId);
      }

      clearInterval(progressTimer);
      setProgress(100);

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Processing failed. Please check your inputs.');
      }

      setResult(data);
      if (data?.file) {
        try {
          const prev = JSON.parse(localStorage.getItem('filovra-recent-files') || '[]');
          const newEntry = {
            filename: data.file.filename,
            size: formatBytes(data.file.size),
            downloadUrl: data.file.downloadUrl.startsWith('http') ? data.file.downloadUrl : `${apiBase}${data.file.downloadUrl}`,
            toolName: tool.name,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          };
          const filtered = prev.filter((f) => f.filename !== newEntry.filename);
          localStorage.setItem('filovra-recent-files', JSON.stringify([newEntry, ...filtered.slice(0, 19)]));
        } catch {
          // Ignore
        }
      }
      toast.success(`${tool.name} completed successfully!`);
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setProcessing(false);
    }
  };

  // Immediate Server File Cleanup
  const handleCleanup = async () => {
    if (!result?.file?.token) return;
    try {
      await fetch(`${apiBase}/api/process/cleanup/${result.file.token}`, { method: 'DELETE' });
      toast.success('Temporary file securely removed from server.');
      resetAll();
    } catch (err) {
      toast.error('Cleanup request failed.');
    }
  };

  // Download Client Generator (Canvas)
  const downloadCanvasImage = (format = 'png') => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `${tool.id}_filovra.${format}`;
    link.href = canvasRef.current.toDataURL(`image/${format}`);
    link.click();
    toast.success('Downloaded generated file!');
  };

  return (
    <div className="w-full">
      {/* ─── Generator Tools UI ─────────────────────────────────────────────────── */}
      {isGenerator && (
        <div className="space-y-6">
          <div className="grid md:grid-cols-2 gap-8 items-start">
            <div className="card-depth p-6 space-y-4">
              <h3 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                Configuration Controls
              </h3>

              {tool.id === 'qr-code-generator' && (
                <>
                  <div>
                    <label className="text-xs uppercase font-semibold text-muted block mb-1">
                      Text or Destination URL
                    </label>
                    <input
                      type="text"
                      className="input-field w-full text-sm"
                      value={options.qrText}
                      onChange={(e) => setOptions({ ...options, qrText: e.target.value })}
                      placeholder="https://example.com"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs uppercase font-semibold text-muted block mb-1">
                        Dark Color
                      </label>
                      <input
                        type="color"
                        className="w-full h-10 rounded cursor-pointer bg-transparent border border-white/10"
                        value={options.qrDark}
                        onChange={(e) => setOptions({ ...options, qrDark: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="text-xs uppercase font-semibold text-muted block mb-1">
                        Light Color
                      </label>
                      <input
                        type="color"
                        className="w-full h-10 rounded cursor-pointer bg-transparent border border-white/10"
                        value={options.qrLight}
                        onChange={(e) => setOptions({ ...options, qrLight: e.target.value })}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs uppercase font-semibold text-muted block mb-1">
                      Size: {options.qrSize}px
                    </label>
                    <input
                      type="range"
                      min="150"
                      max="600"
                      step="10"
                      value={options.qrSize}
                      onChange={(e) => setOptions({ ...options, qrSize: parseInt(e.target.value, 10) })}
                      className="w-full accent-sky-500"
                    />
                  </div>
                </>
              )}

              {tool.id === 'placeholder-image' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs uppercase font-semibold text-muted block mb-1">Width (px)</label>
                      <input
                        type="number"
                        className="input-field w-full text-sm"
                        value={options.placeholderWidth}
                        onChange={(e) => setOptions({ ...options, placeholderWidth: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="text-xs uppercase font-semibold text-muted block mb-1">Height (px)</label>
                      <input
                        type="number"
                        className="input-field w-full text-sm"
                        value={options.placeholderHeight}
                        onChange={(e) => setOptions({ ...options, placeholderHeight: e.target.value })}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs uppercase font-semibold text-muted block mb-1">Label Text</label>
                    <input
                      type="text"
                      className="input-field w-full text-sm"
                      value={options.placeholderText}
                      onChange={(e) => setOptions({ ...options, placeholderText: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs uppercase font-semibold text-muted block mb-1">Background Color</label>
                      <input
                        type="color"
                        className="w-full h-10 rounded cursor-pointer bg-transparent border border-white/10"
                        value={options.placeholderBg}
                        onChange={(e) => setOptions({ ...options, placeholderBg: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="text-xs uppercase font-semibold text-muted block mb-1">Text Color</label>
                      <input
                        type="color"
                        className="w-full h-10 rounded cursor-pointer bg-transparent border border-[var(--border-medium)]"
                        value={options.placeholderColor}
                        onChange={(e) => setOptions({ ...options, placeholderColor: e.target.value })}
                      />
                    </div>
                  </div>
                </>
              )}

              {tool.id === 'generate-signature' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs uppercase font-semibold text-muted block mb-1">Pen Color</label>
                      <input
                        type="color"
                        className="w-full h-10 rounded cursor-pointer bg-transparent border border-white/10"
                        value={brushColor}
                        onChange={(e) => setBrushColor(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-xs uppercase font-semibold text-muted block mb-1">Pen Size: {brushSize}px</label>
                      <input
                        type="range"
                        min="1"
                        max="20"
                        value={brushSize}
                        onChange={(e) => setBrushSize(parseInt(e.target.value, 10))}
                        className="w-full accent-sky-500"
                      />
                    </div>
                  </div>
                  <button type="button" onClick={clearSignature} className="btn-secondary text-xs py-2 px-3 w-full">
                    Clear Signature
                  </button>
                  <p className="text-[11px] text-muted">
                    Draw your signature on the pad with your mouse or finger. Download it as a transparent PNG or a scalable SVG, then use it with Sign PDF or Merge Photo &amp; Signature.
                  </p>
                </>
              )}

              <div className="pt-3">
                {tool.id === 'generate-signature' ? (
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        if (!sigCanvasRef.current) return;
                        const link = document.createElement('a');
                        link.download = 'signature_filovra.png';
                        link.href = sigCanvasRef.current.toDataURL('image/png');
                        link.click();
                        toast.success('Downloaded signature PNG!');
                      }}
                      className="btn-primary flex items-center justify-center gap-2"
                    >
                      <Download className="w-4 h-4" /> Download PNG
                    </button>
                    <button
                      type="button"
                      onClick={downloadSignatureSvg}
                      className="btn-secondary flex items-center justify-center gap-2"
                    >
                      <Download className="w-4 h-4" /> Download SVG
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => downloadCanvasImage('png')}
                    className="btn-primary w-full flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" /> Download PNG
                  </button>
                )}
              </div>
            </div>

            {/* Live Canvas Preview */}
            <div className="card-depth p-6 flex flex-col items-center justify-center min-h-[300px]">
              <h4 className="text-xs font-semibold uppercase text-muted mb-4">
                {tool.id === 'generate-signature' ? 'Signature Pad — draw here' : 'Live Preview'}
              </h4>
              <div className="p-4 bg-[var(--bg-secondary)] rounded-xl border border-[var(--border-subtle)] max-w-full overflow-auto">
                {tool.id === 'generate-signature' ? (
                  <canvas
                    ref={sigCanvasRef}
                    className="max-w-full h-auto rounded shadow-lg bg-white touch-none cursor-crosshair"
                    onPointerDown={onSigPointerDown}
                    onPointerMove={onSigPointerMove}
                    onPointerUp={onSigPointerUp}
                    onPointerLeave={onSigPointerUp}
                  />
                ) : (
                  <canvas ref={canvasRef} className="max-w-full h-auto rounded shadow-lg" />
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── File Upload Dropzone (for non-generator tools) ────────────────────── */}
      {!isGenerator && files.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <motion.div
            {...getRootProps()}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            className="border-2 border-dashed rounded-2xl p-10 text-center transition-all cursor-pointer flex flex-col items-center justify-center relative overflow-hidden"
            style={{
              minHeight: '270px',
              borderColor: isDragActive
                ? (isLight ? '#D4AF37' : '#D4AF37')
                : 'var(--border-medium)',
              background: isDragActive
                ? (isLight ? 'rgba(212, 175, 55, 0.12)' : 'rgba(212, 175, 55, 0.14)')
                : 'var(--bg-secondary)',
              boxShadow: isDragActive
                ? (isLight ? '0 0 30px rgba(212, 175, 55, 0.35)' : '0 0 32px rgba(212, 175, 55, 0.35)')
                : 'var(--shadow-sm)',
            }}
          >
            <input {...getInputProps()} />
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110 shadow-sm"
              style={{
                background: isLight ? 'rgba(40, 32, 12, 0.08)' : 'rgba(212, 175, 55, 0.16)',
                border: isLight ? '1px solid rgba(40, 32, 12, 0.2)' : '1px solid rgba(212, 175, 55, 0.35)',
                color: isLight ? '#A67C00' : '#D4AF37',
              }}
            >
              <Upload className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
              {isDragActive ? 'Drop your files here...' : `Upload ${tool.name} file`}
            </h3>
            <p className="text-xs mb-4 max-w-md" style={{ color: 'var(--text-muted)' }}>
              {isMultiple
                ? 'Drag & drop multiple files, or click to browse. Max 35MB per file.'
                : 'Drag & drop your file here, or click to select from your device.'}
            </p>
            <div className="flex flex-wrap gap-1.5 justify-center">
              {tool.inputFormats.map((fmt) => (
                <span
                  key={fmt}
                  className="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded uppercase"
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }}
                >
                  .{fmt}
                </span>
              ))}
            </div>
          </motion.div>

          {/* Optional Textarea for text-based tools */}
          {isTextTool && (
            <div className="card-depth p-5 mt-4">
              <h4 className="text-xs font-semibold uppercase text-muted mb-2">Or enter text directly</h4>
              <textarea
                className="input-field w-full text-sm font-mono h-28"
                placeholder="Type or paste document text here to process..."
                value={options.text}
                onChange={(e) => setOptions({ ...options, text: e.target.value })}
              />
              {options.text && (
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={handleProcess}
                    disabled={processing}
                    className="btn-primary text-xs py-2 px-4"
                  >
                    Analyze Text
                  </button>
                </div>
              )}
            </div>
          )}
        </motion.div>
      )}

      {/* ─── Selected File(s) & Tool Workspace Controls ───────────────────────── */}
      {!isGenerator && files.length > 0 && !result && (
        <div className="space-y-6">
          {/* File Badges */}
          <div className="card-depth p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 overflow-hidden">
              {files[0]?.preview ? (
                <img
                  src={files[0].preview}
                  alt={files[0].name}
                  className="w-12 h-12 object-cover rounded-lg border border-white/10 shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                  <FileText className="w-6 h-6 text-[var(--accent-electric)]" />
                </div>
              )}
              <div className="truncate">
                <p className="text-sm font-semibold truncate max-w-xs">{files[0]?.name}</p>
                <p className="text-xs text-muted">
                  {formatBytes(files[0]?.size)}
                  {files.length > 1 && ` (+${files.length - 1} more file${files.length > 2 ? 's' : ''})`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={resetAll}
              className="btn-ghost text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" /> Remove
            </button>
          </div>

          {/* Multiple files preview list (if merge/bulk) */}
          {files.length > 1 && (
            <div className="card-depth p-4 space-y-2 max-h-48 overflow-y-auto">
              <h4 className="text-xs font-semibold uppercase text-muted mb-2">Selected Files ({files.length})</h4>
              {files.map((f, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs py-1.5 px-3 rounded bg-white/5">
                  <span className="truncate max-w-sm">{idx + 1}. {f.name}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-muted">{formatBytes(f.size)}</span>
                    <button type="button" onClick={() => removeFile(idx)} className="text-rose-400 hover:text-rose-300">
                      ×
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Tool-specific interactive controls */}
          <div className="card-depth p-6 space-y-5">
            <h3 className="text-sm font-semibold uppercase text-muted flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[var(--accent-electric)]" /> Tool Settings
            </h3>

            {/* Resize Image */}
            {['resize-image', 'a4-resize', 'resize-35x45mm', 'resize-2x2inch', 'resize-4x6', 'wallet-size-photo', 'passport-size-photo', 'instagram-crop', 'pan-card-photo', 'ssc-upsc-photo', 'signature-resize', 'whatsapp-dp'].includes(tool.id) && (
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-semibold text-muted block mb-1">Target Width (px)</label>
                  <input
                    type="number"
                    className="input-field w-full text-sm"
                    placeholder="e.g. 1920"
                    value={options.width}
                    onChange={(e) => setOptions({ ...options, width: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted block mb-1">Target Height (px)</label>
                  <input
                    type="number"
                    className="input-field w-full text-sm"
                    placeholder="e.g. 1080"
                    value={options.height}
                    onChange={(e) => setOptions({ ...options, height: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted block mb-1">Fitting Mode</label>
                  <select
                    className="input-field w-full text-sm"
                    value={options.fit}
                    onChange={(e) => setOptions({ ...options, fit: e.target.value })}
                  >
                    <option value="inside">Preserve Aspect Ratio (Inside)</option>
                    <option value="cover">Crop to Fit (Cover)</option>
                    <option value="fill">Exact Stretch (Fill)</option>
                  </select>
                </div>
              </div>
            )}

            {/* Rotate & Flip */}
            {['rotate-image', 'flip-image'].includes(tool.id) && (
              <div className="flex flex-wrap gap-3">
                {[
                  { label: 'Rotate 90° CW', angle: 90, flipH: false, flipV: false },
                  { label: 'Rotate 180°', angle: 180, flipH: false, flipV: false },
                  { label: 'Rotate 90° CCW', angle: 270, flipH: false, flipV: false },
                  { label: 'Flip Horizontal', angle: 0, flipH: true, flipV: false },
                  { label: 'Flip Vertical', angle: 0, flipH: false, flipV: true },
                ].map((act, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() =>
                      setOptions({
                        ...options,
                        angle: act.angle,
                        flipH: act.flipH,
                        flipV: act.flipV,
                      })
                    }
                    className={`btn-secondary text-xs py-2 px-3.5 ${
                      options.angle === act.angle && options.flipH === act.flipH && options.flipV === act.flipV
                        ? 'border-[var(--accent-electric)] text-[var(--accent-electric)] bg-[var(--accent-soft)]'
                        : ''
                    }`}
                  >
                    {act.label}
                  </button>
                ))}
              </div>
            )}

            {/* Watermark */}
            {['watermark-image', 'add-watermark-pdf'].includes(tool.id) && (
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-muted block mb-1">Watermark Text</label>
                  <input
                    type="text"
                    className="input-field w-full text-sm"
                    placeholder="Filovra Confidential"
                    value={options.text}
                    onChange={(e) => setOptions({ ...options, text: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted block mb-1">Font Size: {options.fontSize}px</label>
                  <input
                    type="range"
                    min="14"
                    max="72"
                    value={options.fontSize}
                    onChange={(e) => setOptions({ ...options, fontSize: e.target.value })}
                    className="w-full accent-sky-500"
                  />
                </div>
              </div>
            )}

            {/* Remove Background Settings */}
            {['remove-background', 'transparent-png', 'remove-white-bg'].includes(tool.id) && (
              <div className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-muted block mb-1">
                      Background Sampling Mode
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setOptions({ ...options, useAutoBg: true, targetColor: '' })}
                        className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                          options.useAutoBg
                            ? 'bg-[var(--accent-primary)] text-[#1A1405] shadow-md'
                            : 'bg-white/5 border border-white/10 text-muted'
                        }`}
                      >
                        Auto Border Detect
                      </button>
                      <button
                        type="button"
                        onClick={() => setOptions({ ...options, useAutoBg: false, targetColor: options.targetColor || '#ffffff' })}
                        className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                          !options.useAutoBg
                            ? 'bg-[var(--accent-primary)] text-[#1A1405] shadow-md'
                            : 'bg-white/5 border border-white/10 text-muted'
                        }`}
                      >
                        Custom Color Key
                      </button>
                    </div>
                  </div>

                  {!options.useAutoBg && (
                    <div>
                      <label className="text-xs font-semibold text-muted block mb-1">
                        Target Backdrop Color to Erase
                      </label>
                      <div className="flex items-center gap-3">
                        <input
                          type="color"
                          className="w-12 h-9 rounded cursor-pointer bg-transparent border border-white/10"
                          value={options.targetColor || '#ffffff'}
                          onChange={(e) => setOptions({ ...options, targetColor: e.target.value })}
                        />
                        <span className="text-xs font-mono text-muted">{options.targetColor || '#ffffff'}</span>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-muted">Removal Tolerance / Sensitivity: {options.tolerance || 28}%</span>
                    <span className="text-[var(--accent-electric)]">
                      {(options.tolerance || 28) < 20 ? 'Gentle (Preserves soft details)' : (options.tolerance || 28) < 45 ? 'Balanced (Recommended)' : 'Aggressive Cut'}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="8"
                    max="65"
                    value={options.tolerance || 28}
                    onChange={(e) => setOptions({ ...options, tolerance: parseInt(e.target.value, 10) })}
                    className="w-full accent-sky-500"
                  />
                  <p className="text-[11px] text-muted mt-2 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[var(--accent-electric)] shrink-0" />
                    Subject facial protection active: Boundary flood-fill preserves inner face, eyes, and beard details.
                  </p>
                </div>
              </div>
            )}

            {/* Change Background Settings */}
            {tool.id === 'change-background' && (
              <div className="space-y-5">
                <div>
                  <label className="text-xs font-semibold text-muted block mb-2">
                    Choose New Background Type
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setChangeBgMode('color')}
                      className={`p-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-semibold transition-all ${
                        changeBgMode === 'color'
                          ? 'border-[var(--accent-electric)] bg-[var(--accent-soft)] text-[var(--accent-electric)] shadow-sm'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-muted hover:border-white/20'
                      }`}
                    >
                      <Palette className="w-4 h-4" />
                      Solid / Custom Color
                    </button>

                    <button
                      type="button"
                      onClick={() => setChangeBgMode('image')}
                      className={`p-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-semibold transition-all ${
                        changeBgMode === 'image'
                          ? 'border-[var(--accent-electric)] bg-[var(--accent-soft)] text-[var(--accent-electric)] shadow-sm'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-muted hover:border-white/20'
                      }`}
                    >
                      <ImageIcon className="w-4 h-4" />
                      Custom Backdrop Image
                    </button>
                  </div>
                </div>

                {/* Option 1: Solid or Any Custom Color */}
                {changeBgMode === 'color' && (
                  <div className="space-y-3.5 p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-muted">
                        Color Presets
                      </label>
                      <span className="text-[11px] font-mono text-muted">
                        Selected: <span className="font-semibold text-white uppercase">{changeBgColor}</span>
                      </span>
                    </div>

                    {/* Quick Swatches (White, Black, and more) */}
                    <div className="flex flex-wrap gap-2">
                      {[
                        { label: 'White', hex: '#ffffff' },
                        { label: 'Black', hex: '#000000' },
                        { label: 'Light Gray', hex: '#e2e8f0' },
                        { label: 'Dark Slate', hex: '#0f172a' },
                        { label: 'Studio Blue', hex: '#2563eb' },
                        { label: 'Vibrant Red', hex: '#ef4444' },
                        { label: 'Emerald', hex: '#10b981' },
                        { label: 'Purple', hex: '#8b5cf6' },
                        { label: 'Amber', hex: '#f59e0b' },
                        { label: 'Rose Pink', hex: '#ec4899' },
                      ].map((preset) => (
                        <button
                          key={preset.hex}
                          type="button"
                          onClick={() => setChangeBgColor(preset.hex)}
                          className={`group flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs transition-all ${
                            changeBgColor.toLowerCase() === preset.hex.toLowerCase()
                              ? 'border-[var(--accent-electric)] bg-[var(--accent-soft-strong)] text-white ring-1 ring-[var(--accent-electric)]'
                              : 'border-white/10 bg-black/20 text-muted hover:border-white/25'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0 shadow-sm"
                            style={{ backgroundColor: preset.hex }}
                          />
                          <span>{preset.label}</span>
                        </button>
                      ))}
                    </div>

                    {/* Pick ANY custom color */}
                    <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center gap-3">
                      <label className="text-xs font-semibold text-muted shrink-0">
                        Pick Any Custom Color:
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          className="w-10 h-9 rounded-lg cursor-pointer bg-transparent border border-white/10"
                          value={changeBgColor}
                          onChange={(e) => setChangeBgColor(e.target.value)}
                        />
                        <input
                          type="text"
                          className="input-field text-xs font-mono w-24 py-1.5 uppercase"
                          value={changeBgColor}
                          onChange={(e) => setChangeBgColor(e.target.value)}
                          placeholder="#ffffff"
                        />
                      </div>
                      <div
                        className="w-8 h-8 rounded-lg border border-white/20 shadow-inner ml-auto"
                        style={{ backgroundColor: changeBgColor }}
                        title="Live Background Preview"
                      />
                    </div>
                  </div>
                )}

                {/* Option 2: Upload Custom Backdrop Image */}
                {changeBgMode === 'image' && (
                  <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-3">
                    <label className="text-xs font-semibold text-muted block">
                      Upload New Backdrop Photo
                    </label>

                    {!bgImagePreview ? (
                      <label className="border-2 border-dashed border-[var(--border-medium)] hover:border-[var(--accent-electric)] rounded-xl p-6 text-center cursor-pointer flex flex-col items-center justify-center transition-all bg-black/10 hover:bg-[var(--accent-soft)] group">
                        <Upload className="w-7 h-7 text-muted group-hover:text-[var(--accent-electric)] mb-2 transition-colors" />
                        <span className="text-xs font-semibold text-white group-hover:text-[var(--accent-electric)]">
                          Click to select background photo
                        </span>
                        <span className="text-[11px] text-muted mt-0.5">
                          Supports JPG, PNG, WebP (auto-scales to cover backdrop)
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setBgImageFile(file);
                              setBgImagePreview(URL.createObjectURL(file));
                            }
                          }}
                        />
                      </label>
                    ) : (
                      <div className="flex items-center justify-between p-3 rounded-xl bg-black/30 border border-white/10">
                        <div className="flex items-center gap-3 overflow-hidden">
                          <img
                            src={bgImagePreview}
                            alt="Background preview"
                            className="w-14 h-14 object-cover rounded-lg border border-white/15 shrink-0"
                          />
                          <div className="truncate">
                            <p className="text-xs font-semibold text-white truncate max-w-xs">
                              {bgImageFile?.name}
                            </p>
                            <p className="text-[11px] text-muted">
                              {formatBytes(bgImageFile?.size)} • Backdrop Ready
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <label className="btn-secondary text-[11px] py-1.5 px-3 cursor-pointer">
                            Change
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  setBgImageFile(file);
                                  setBgImagePreview(URL.createObjectURL(file));
                                }
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setBgImageFile(null);
                              if (bgImagePreview) URL.revokeObjectURL(bgImagePreview);
                              setBgImagePreview(null);
                            }}
                            className="text-rose-400 hover:text-rose-300 p-1.5"
                            title="Remove backdrop photo"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-2 text-[11px] text-muted">
                  <Sparkles className="w-3.5 h-3.5 text-[var(--accent-electric)] shrink-0" />
                  <span>
                    AI will automatically extract the subject from your main photo and place it seamlessly onto your chosen {changeBgMode === 'color' ? 'color' : 'backdrop image'}.
                  </span>
                </div>
              </div>
            )}

            {/* Merge Photos */}
            {tool.id === 'merge-photos' && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-muted block mb-1">Merge Direction</label>
                  <div className="flex gap-2">
                    {[
                      { id: 'horizontal', label: 'Side by Side' },
                      { id: 'vertical', label: 'Top to Bottom' },
                    ].map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setOptions({ ...options, mergeDirection: d.id })}
                        className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                          options.mergeDirection === d.id
                            ? 'bg-[var(--accent-primary)] text-[#1A1405] shadow-md'
                            : 'bg-white/5 border border-white/10 text-muted'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-muted block mb-1">Gap Between Photos: {options.canvasGap}px</label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={options.canvasGap}
                      onChange={(e) => setOptions({ ...options, canvasGap: e.target.value })}
                      className="w-full accent-sky-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-muted block mb-1">Background Color</label>
                    <input
                      type="color"
                      className="w-full h-10 rounded cursor-pointer bg-transparent border border-white/10"
                      value={options.canvasBg}
                      onChange={(e) => setOptions({ ...options, canvasBg: e.target.value })}
                    />
                  </div>
                </div>
                <p className="text-[11px] text-muted">Add 2 or more photos above — they are scaled to a common {options.mergeDirection === 'vertical' ? 'width' : 'height'} and stitched together.</p>
              </div>
            )}

            {/* Photo Collage */}
            {tool.id === 'photo-collage' && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-muted block mb-1">Columns: {options.collageColumns}</label>
                    <input
                      type="range"
                      min="1"
                      max="6"
                      value={options.collageColumns}
                      onChange={(e) => setOptions({ ...options, collageColumns: e.target.value })}
                      className="w-full accent-sky-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-muted block mb-1">Gap: {options.canvasGap}px</label>
                    <input
                      type="range"
                      min="0"
                      max="60"
                      value={options.canvasGap}
                      onChange={(e) => setOptions({ ...options, canvasGap: e.target.value })}
                      className="w-full accent-sky-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-muted block mb-1">Background Color</label>
                    <input
                      type="color"
                      className="w-full h-10 rounded cursor-pointer bg-transparent border border-white/10"
                      value={options.canvasBg}
                      onChange={(e) => setOptions({ ...options, canvasBg: e.target.value })}
                    />
                  </div>
                </div>
                <p className="text-[11px] text-muted">Photos are centre-cropped into square grid cells.</p>
              </div>
            )}

            {/* Meme Generator */}
            {tool.id === 'meme-generator' && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-muted block mb-1">Top Text</label>
                  <input
                    type="text"
                    className="input-field w-full text-sm"
                    placeholder="TOP TEXT"
                    value={options.memeTopText}
                    onChange={(e) => setOptions({ ...options, memeTopText: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted block mb-1">Bottom Text</label>
                  <input
                    type="text"
                    className="input-field w-full text-sm"
                    placeholder="BOTTOM TEXT"
                    value={options.memeBottomText}
                    onChange={(e) => setOptions({ ...options, memeBottomText: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted block mb-1">
                    Font Size: {parseInt(options.memeFontSize, 10) > 0 ? `${options.memeFontSize}px` : 'Auto'}
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="160"
                    step="4"
                    value={options.memeFontSize}
                    onChange={(e) => setOptions({ ...options, memeFontSize: e.target.value })}
                    className="w-full accent-sky-500"
                  />
                </div>
              </div>
            )}

            {/* Draw on Image */}
            {tool.id === 'drawing-on-image' && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-4 items-end">
                  <div>
                    <label className="text-xs font-semibold text-muted block mb-1">Brush Color</label>
                    <input
                      type="color"
                      className="w-full h-10 rounded cursor-pointer bg-transparent border border-white/10"
                      value={brushColor}
                      onChange={(e) => setBrushColor(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-muted block mb-1">Brush Size: {brushSize}px</label>
                    <input
                      type="range"
                      min="1"
                      max="40"
                      value={brushSize}
                      onChange={(e) => setBrushSize(parseInt(e.target.value, 10))}
                      className="w-full accent-sky-500"
                    />
                  </div>
                  <button type="button" onClick={clearDrawing} className="btn-secondary text-xs py-2 px-3">
                    Clear Drawing
                  </button>
                </div>
                <div className="rounded-xl overflow-hidden border border-white/10 bg-black/20 flex items-center justify-center">
                  <canvas
                    ref={drawCanvasRef}
                    className="max-w-full h-auto touch-none cursor-crosshair"
                    onPointerDown={onDrawPointerDown}
                    onPointerMove={onDrawPointerMove}
                    onPointerUp={onDrawPointerUp}
                    onPointerLeave={onDrawPointerUp}
                  />
                </div>
                <p className="text-[11px] text-muted">Draw directly on the image with your mouse or finger, then run the tool to download the result.</p>
              </div>
            )}

            {/* Merge Photo & Signature */}
            {tool.id === 'merge-photo-signature' && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-muted block mb-1">Signature Image</label>
                  {!bgImagePreview ? (
                    <label className="border-2 border-dashed border-[var(--border-medium)] hover:border-[var(--accent-electric)] rounded-xl p-4 text-center cursor-pointer flex flex-col items-center justify-center transition-all bg-black/10 hover:bg-[var(--accent-soft)]">
                      <Upload className="w-6 h-6 text-muted mb-1" />
                      <span className="text-xs font-semibold">Click to upload a signature image (transparent PNG works best — create one with Generate Signature)</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setBgImageFile(file);
                            setBgImagePreview(URL.createObjectURL(file));
                          }
                        }}
                      />
                    </label>
                  ) : (
                    <div className="flex items-center justify-between p-3 rounded-xl bg-black/30 border border-white/10">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <img src={bgImagePreview} alt="Signature preview" className="h-10 object-contain rounded bg-white/80 px-1 shrink-0" />
                        <p className="text-xs font-semibold truncate max-w-xs">{bgImageFile?.name}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setBgImageFile(null);
                          if (bgImagePreview) URL.revokeObjectURL(bgImagePreview);
                          setBgImagePreview(null);
                        }}
                        className="text-rose-400 hover:text-rose-300 p-1.5"
                        title="Remove signature image"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-muted block mb-1">Position</label>
                    <select
                      className="input-field w-full text-sm"
                      value={options.sigPosition}
                      onChange={(e) => setOptions({ ...options, sigPosition: e.target.value })}
                    >
                      <option value="bottom-right">Bottom Right</option>
                      <option value="bottom-left">Bottom Left</option>
                      <option value="bottom-center">Bottom Center</option>
                      <option value="top-right">Top Right</option>
                      <option value="top-left">Top Left</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-muted block mb-1">Signature Width: {options.sigScale}%</label>
                    <input
                      type="range"
                      min="5"
                      max="90"
                      value={options.sigScale}
                      onChange={(e) => setOptions({ ...options, sigScale: e.target.value })}
                      className="w-full accent-sky-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-muted block mb-1">Opacity: {Number(options.sigOpacity).toFixed(2)}</label>
                    <input
                      type="range"
                      min="0.1"
                      max="1"
                      step="0.05"
                      value={options.sigOpacity}
                      onChange={(e) => setOptions({ ...options, sigOpacity: e.target.value })}
                      className="w-full accent-sky-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Erase / Inpaint region tools */}
            {['remove-watermark', 'remove-logo', 'erase-object'].includes(tool.id) && (
              <div className="space-y-4">
                <p className="text-xs text-muted">
                  Describe the rectangular area to erase, in percent of the image size (measured from the top-left corner). The area is filled in from the surrounding pixels.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {[
                    { key: 'regionX', label: 'Left (X %)' },
                    { key: 'regionY', label: 'Top (Y %)' },
                    { key: 'regionWidth', label: 'Width %' },
                    { key: 'regionHeight', label: 'Height %' },
                  ].map((ctl) => (
                    <div key={ctl.key}>
                      <label className="text-xs font-semibold text-muted block mb-1">{ctl.label}: {options[ctl.key]}</label>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={options[ctl.key]}
                        onChange={(e) => setOptions({ ...options, [ctl.key]: e.target.value })}
                        className="w-full accent-sky-500"
                      />
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-muted">
                  Tip: measure roughly — e.g. a watermark in the bottom-right corner is around X 70, Y 85, Width 28, Height 12. Works best on textured or gradient backgrounds.
                </p>
              </div>
            )}

            {/* Old Photo Enhancer */}
            {tool.id === 'old-photo-enhancer' && (
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold text-muted">Restoration Strength: {Number(options.strength || 1).toFixed(1)}</span>
                  <span className="text-[var(--accent-electric)]">
                    {Number(options.strength || 1) < 0.8 ? 'Gentle' : Number(options.strength || 1) < 1.4 ? 'Balanced (Recommended)' : 'Strong'}
                  </span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.1"
                  value={options.strength || 1}
                  onChange={(e) => setOptions({ ...options, strength: e.target.value })}
                  className="w-full accent-sky-500"
                />
                <p className="text-[11px] text-muted mt-2">
                  Corrects age yellowing (white balance), recovers faded contrast, and reduces grain.
                </p>
              </div>
            )}

            {/* Edit PDF (overlay) */}
            {tool.id === 'edit-pdf' && (
              <div className="space-y-4">
                <p className="text-xs text-muted">
                  Cover a rectangular area of a page and write new text over it. Coordinates are in percent of the page size, measured from the top-left corner.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-muted block mb-1">Page</label>
                    <input
                      type="number"
                      min="1"
                      className="input-field w-full text-sm"
                      value={options.editPage}
                      onChange={(e) => setOptions({ ...options, editPage: e.target.value })}
                    />
                  </div>
                  {[
                    { key: 'regionX', label: 'Left (X %)' },
                    { key: 'regionY', label: 'Top (Y %)' },
                    { key: 'regionWidth', label: 'Width %' },
                    { key: 'regionHeight', label: 'Height %' },
                  ].map((ctl) => (
                    <div key={ctl.key}>
                      <label className="text-xs font-semibold text-muted block mb-1">{ctl.label}: {options[ctl.key]}</label>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={options[ctl.key]}
                        onChange={(e) => setOptions({ ...options, [ctl.key]: e.target.value })}
                        className="w-full accent-sky-500"
                      />
                    </div>
                  ))}
                </div>
                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="text-xs font-semibold text-muted block mb-1">Replacement Text (leave blank to just cover the area)</label>
                    <input
                      type="text"
                      className="input-field w-full text-sm"
                      placeholder="New text to write over the covered area"
                      value={options.editText}
                      onChange={(e) => setOptions({ ...options, editText: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-muted block mb-1">Cover Color</label>
                    <select
                      className="input-field w-full text-sm"
                      value={options.coverColor}
                      onChange={(e) => setOptions({ ...options, coverColor: e.target.value })}
                    >
                      <option value="white">White (dark text)</option>
                      <option value="black">Black (light text)</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted block mb-1">Font Size: {options.fontSize}px</label>
                  <input
                    type="range"
                    min="8"
                    max="48"
                    value={options.fontSize}
                    onChange={(e) => setOptions({ ...options, fontSize: e.target.value })}
                    className="w-full accent-sky-500"
                  />
                </div>
              </div>
            )}

            {/* Unblur Image */}
            {tool.id === 'unblur-image' && (
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold text-muted">Sharpening Strength: {options.strength}</span>
                  <span className="text-[var(--accent-electric)]">
                    {options.strength < 2 ? 'Gentle' : options.strength < 5 ? 'Balanced (Recommended)' : 'Strong'}
                  </span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="10"
                  step="0.5"
                  value={options.strength}
                  onChange={(e) => setOptions({ ...options, strength: e.target.value })}
                  className="w-full accent-sky-500"
                />
                <p className="text-[11px] text-muted mt-2">
                  Recovers perceived detail from soft or slightly out-of-focus photos.
                </p>
              </div>
            )}

            {/* Beautify Image */}
            {tool.id === 'beautify-image' && (
              <div className="space-y-4">
                {[
                  { key: 'brightness', label: 'Brightness', min: '0.7', max: '1.4', step: '0.01' },
                  { key: 'saturation', label: 'Saturation', min: '0.7', max: '1.8', step: '0.01' },
                  { key: 'contrast', label: 'Contrast', min: '0.7', max: '1.4', step: '0.01' },
                ].map((ctl) => (
                  <div key={ctl.key}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-semibold text-muted">{ctl.label}: {Number(options[ctl.key] || 1).toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={ctl.min}
                      max={ctl.max}
                      step={ctl.step}
                      value={options[ctl.key]}
                      onChange={(e) => setOptions({ ...options, [ctl.key]: e.target.value })}
                      className="w-full accent-sky-500"
                    />
                  </div>
                ))}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-muted">Skin Smoothing: {options.smoothness}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="2"
                    step="0.2"
                    value={options.smoothness}
                    onChange={(e) => setOptions({ ...options, smoothness: e.target.value })}
                    className="w-full accent-sky-500"
                  />
                </div>
              </div>
            )}

            {/* Increase Resolution */}
            {tool.id === 'increase-resolution' && (
              <div>
                <label className="text-xs font-semibold text-muted block mb-1">Upscale Factor</label>
                <div className="flex flex-wrap gap-2">
                  {[2, 3, 4].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setOptions({ ...options, scale: s })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        Number(options.scale) === s
                          ? 'bg-[var(--accent-primary)] text-[#1A1405] shadow-md'
                          : 'bg-white/5 border border-white/10 text-muted hover:border-white/25'
                      }`}
                    >
                      {s}× Upscale
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-muted mt-2">
                  High-quality Lanczos resampling with a finishing sharpen.
                </p>
              </div>
            )}

            {/* Blur Background */}
            {tool.id === 'blur-background' && (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-muted">Background Blur: {options.blurRadius}px</span>
                  </div>
                  <input
                    type="range"
                    min="2"
                    max="40"
                    step="1"
                    value={options.blurRadius}
                    onChange={(e) => setOptions({ ...options, blurRadius: e.target.value })}
                    className="w-full accent-sky-500"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-muted">Subject Detection Tolerance: {options.tolerance || 28}%</span>
                  </div>
                  <input
                    type="range"
                    min="8"
                    max="65"
                    value={options.tolerance || 28}
                    onChange={(e) => setOptions({ ...options, tolerance: parseInt(e.target.value, 10) })}
                    className="w-full accent-sky-500"
                  />
                  <p className="text-[11px] text-muted mt-2">
                    Keeps the subject sharp and blurs everything behind it (portrait effect).
                  </p>
                </div>
              </div>
            )}

            {/* Compression & Quality */}
            {['compress-image', 'bulk-compress'].includes(tool.id) && (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-muted">Compression Quality: {options.quality}%</span>
                    <span className="text-[var(--accent-electric)]">
                      {options.quality > 80 ? 'High Quality' : options.quality > 50 ? 'Balanced' : 'Max Compression'}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="15"
                    max="95"
                    value={options.quality}
                    onChange={(e) => setOptions({ ...options, quality: e.target.value })}
                    className="w-full accent-sky-500"
                  />
                </div>
              </div>
            )}

            {/* Format Conversion */}
            {['convert-image', 'webp-converter', 'compress-image'].includes(tool.id) && (
              <div>
                <label className="text-xs font-semibold text-muted block mb-1">Target Output Format</label>
                <div className="flex flex-wrap gap-2">
                  {['webp', 'jpg', 'png', 'avif'].map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setOptions({ ...options, format: fmt })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono uppercase font-semibold transition-all ${
                        options.format === fmt
                          ? 'bg-[var(--accent-primary)] text-[#1A1405] shadow-md'
                          : 'bg-white/5 border border-white/10 text-muted hover:border-white/25'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Scan to PDF */}
            {tool.id === 'scan-to-pdf' && (
              <div className="space-y-3">
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.scanGrayscale}
                    onChange={(e) => setOptions({ ...options, scanGrayscale: e.target.checked })}
                  />
                  <span>Grayscale scan look (contrast-normalised, like a flatbed scanner)</span>
                </label>
                <p className="text-[11px] text-muted">
                  Each uploaded image becomes one page of the PDF, in order.
                </p>
              </div>
            )}

            {/* PDF to JPG / PDF to PowerPoint resolution */}
            {['pdf-to-jpg', 'pdf-to-powerpoint'].includes(tool.id) && (
              <div>
                <label className="text-xs font-semibold text-muted block mb-1">Render Resolution</label>
                <div className="flex flex-wrap gap-2">
                  {[72, 150, 300].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setOptions({ ...options, dpi: d })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        Number(options.dpi) === d
                          ? 'bg-[var(--accent-primary)] text-[#1A1405] shadow-md'
                          : 'bg-white/5 border border-white/10 text-muted hover:border-white/25'
                      }`}
                    >
                      {d} DPI
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-muted mt-2">
                  Single-page PDFs download as one JPG; multi-page PDFs download as a ZIP of page images.
                </p>
              </div>
            )}

            {/* Sign PDF */}
            {tool.id === 'sign-pdf' && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-muted block mb-1">Signature Image (optional)</label>
                  {!bgImagePreview ? (
                    <label className="border-2 border-dashed border-[var(--border-medium)] hover:border-[var(--accent-electric)] rounded-xl p-4 text-center cursor-pointer flex flex-col items-center justify-center transition-all bg-black/10 hover:bg-[var(--accent-soft)]">
                      <Upload className="w-6 h-6 text-muted mb-1" />
                      <span className="text-xs font-semibold">Click to upload a signature image (PNG with transparency works best)</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setBgImageFile(file);
                            setBgImagePreview(URL.createObjectURL(file));
                          }
                        }}
                      />
                    </label>
                  ) : (
                    <div className="flex items-center justify-between p-3 rounded-xl bg-black/30 border border-white/10">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <img src={bgImagePreview} alt="Signature preview" className="h-10 object-contain rounded bg-white/80 px-1 shrink-0" />
                        <p className="text-xs font-semibold truncate max-w-xs">{bgImageFile?.name}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setBgImageFile(null);
                          if (bgImagePreview) URL.revokeObjectURL(bgImagePreview);
                          setBgImagePreview(null);
                        }}
                        className="text-rose-400 hover:text-rose-300 p-1.5"
                        title="Remove signature image"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
                {!bgImageFile && (
                  <div>
                    <label className="text-xs font-semibold text-muted block mb-1">Or type your name as a signature</label>
                    <input
                      type="text"
                      className="input-field w-full text-sm"
                      placeholder="e.g. Muhammad Ali Raza"
                      value={options.signerName}
                      onChange={(e) => setOptions({ ...options, signerName: e.target.value })}
                    />
                  </div>
                )}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-muted block mb-1">Signature Position</label>
                    <select
                      className="input-field w-full text-sm"
                      value={options.signPosition}
                      onChange={(e) => setOptions({ ...options, signPosition: e.target.value })}
                    >
                      <option value="bottom-right">Bottom Right</option>
                      <option value="bottom-left">Bottom Left</option>
                      <option value="bottom-center">Bottom Center</option>
                      <option value="top-right">Top Right</option>
                      <option value="top-left">Top Left</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-muted block mb-1">Page Number (blank = last page)</label>
                    <input
                      type="number"
                      min="1"
                      className="input-field w-full text-sm"
                      placeholder="Last page"
                      value={options.signPage}
                      onChange={(e) => setOptions({ ...options, signPage: e.target.value })}
                    />
                  </div>
                </div>
                <p className="text-[11px] text-muted">
                  Adds a visual electronic signature stamp with the signing date. This is not a cryptographic digital signature.
                </p>
              </div>
            )}

            {/* Fill & Sign PDF Forms */}
            {tool.id === 'pdf-forms' && (
              <div className="space-y-4">
                {formFieldsLoading && (
                  <p className="text-xs text-muted flex items-center gap-2">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Reading form fields from your PDF…
                  </p>
                )}
                {!formFieldsLoading && formFields && formFields.length === 0 && (
                  <p className="text-xs text-amber-400">
                    This PDF has no fillable form fields (AcroForm). Try a PDF that contains an interactive form.
                  </p>
                )}
                {!formFieldsLoading && formFields && formFields.length > 0 && (
                  <>
                    <p className="text-xs font-semibold text-muted">
                      {formFields.length} fillable field{formFields.length > 1 ? 's' : ''} found — enter values below:
                    </p>
                    {formFields.map((f) => (
                      <div key={f.name}>
                        <label className="text-xs font-semibold text-muted block mb-1">
                          {f.name} <span className="font-mono font-normal">({f.type})</span>
                        </label>
                        {f.type === 'checkbox' ? (
                          <label className="flex items-center gap-2 text-xs cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(options.formValues?.[f.name])}
                              onChange={(e) => setOptions({ ...options, formValues: { ...options.formValues, [f.name]: e.target.checked } })}
                            />
                            <span>Checked</span>
                          </label>
                        ) : (f.type === 'dropdown' || f.type === 'radiogroup' || f.type === 'optionlist') && Array.isArray(f.options) ? (
                          <select
                            className="input-field w-full text-sm"
                            value={options.formValues?.[f.name] || ''}
                            onChange={(e) => setOptions({ ...options, formValues: { ...options.formValues, [f.name]: e.target.value } })}
                          >
                            <option value="">— Select —</option>
                            {f.options.map((opt) => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            className="input-field w-full text-sm"
                            value={options.formValues?.[f.name] || ''}
                            onChange={(e) => setOptions({ ...options, formValues: { ...options.formValues, [f.name]: e.target.value } })}
                          />
                        )}
                      </div>
                    ))}
                    <label className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={options.flattenForm}
                        onChange={(e) => setOptions({ ...options, flattenForm: e.target.checked })}
                      />
                      <span>Flatten form after filling (values become permanent page content)</span>
                    </label>
                  </>
                )}
              </div>
            )}

            {/* Split PDF */}
            {tool.id === 'split-pdf' && (
              <div className="space-y-3">
                <label className="text-xs font-semibold text-muted block">Split Mode</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="radio"
                      name="splitMode"
                      value="range"
                      checked={options.splitMode === 'range'}
                      onChange={() => setOptions({ ...options, splitMode: 'range' })}
                    />
                    <span>Extract Page Range</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="radio"
                      name="splitMode"
                      value="all"
                      checked={options.splitMode === 'all'}
                      onChange={() => setOptions({ ...options, splitMode: 'all' })}
                    />
                    <span>All Pages (ZIP Archive)</span>
                  </label>
                </div>
                {options.splitMode === 'range' && (
                  <div>
                    <label className="text-xs font-semibold text-muted block mb-1">Pages to Extract</label>
                    <input
                      type="text"
                      className="input-field w-full text-sm"
                      placeholder="e.g. 1-3, 5"
                      value={options.ranges}
                      onChange={(e) => setOptions({ ...options, ranges: e.target.value })}
                    />
                  </div>
                )}
              </div>
            )}

            {/* PDF Security: Password */}
            {['protect-pdf', 'unlock-pdf'].includes(tool.id) && (
              <div>
                <label className="text-xs font-semibold text-muted block mb-1">
                  {tool.id === 'protect-pdf' ? 'Set Protection Password' : 'Enter PDF Password'}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="input-field w-full text-sm pr-10"
                    placeholder="Enter document password"
                    value={options.password}
                    onChange={(e) => setOptions({ ...options, password: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {/* AI Summarizer / Intelligence options */}
            {tool.id === 'ai-pdf-summarizer' && (
              <div className="space-y-4">
                <label className="text-xs font-semibold text-muted block">AI Action</label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'summarize', label: 'Executive Summary' },
                    { id: 'key-points', label: 'Key Insights' },
                    { id: 'study-questions', label: 'Study Quiz' },
                    { id: 'outline', label: 'Document Outline' },
                    { id: 'ask-pdf', label: 'Ask a Question' },
                  ].map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => setOptions({ ...options, aiTask: task.id })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        (options.aiTask || 'summarize') === task.id
                          ? 'bg-[var(--accent-primary)] text-[#1A1405]'
                          : 'bg-white/5 border border-white/10 text-muted'
                      }`}
                    >
                      {task.label}
                    </button>
                  ))}
                </div>

                {options.aiTask === 'ask-pdf' && (
                  <div>
                    <label className="text-xs font-semibold text-muted block mb-1">Your Question</label>
                    <input
                      type="text"
                      className="input-field w-full text-sm"
                      placeholder="e.g. What are the key findings or deadlines?"
                      value={options.question}
                      onChange={(e) => setOptions({ ...options, question: e.target.value })}
                    />
                  </div>
                )}
              </div>
            )}

            {/* Action Button */}
            <div className="pt-2">
              <button
                type="button"
                onClick={AI_BG_TOOLS.includes(tool.id) ? handleAiRemoveBackground : CANVAS_TOOLS.includes(tool.id) ? handleCanvasTool : handleProcess}
                disabled={processing}
                className="btn-primary w-full flex items-center justify-center gap-2 py-3 text-sm font-semibold"
              >
                {processing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" /> Processing ({progress}%)...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> Run {tool.name}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Processing Progress Bar ──────────────────────────────────────────── */}
      {processing && (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="card-depth p-8 text-center space-y-4 relative overflow-hidden"
          style={{
            background: 'var(--bg-card)',
            boxShadow: isLight
              ? '0 16px 40px rgba(40, 32, 12, 0.12)'
              : '0 20px 50px rgba(0, 0, 0, 0.8), 0 0 30px rgba(212, 175, 55, 0.25)',
          }}
        >
          <div className="relative inline-block">
            <RefreshCw
              className="w-10 h-10 animate-spin mx-auto"
              style={{ color: isLight ? '#A67C00' : '#D4AF37' }}
            />
            <Sparkles
              className="w-4 h-4 absolute -top-1 -right-1 animate-pulse"
              style={{ color: 'var(--accent-electric)' }}
            />
          </div>
          <h4 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
            Processing {tool.name}...
          </h4>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Applying native transformations with precision and speed.
          </p>
          <div
            className="w-full rounded-full h-3 overflow-hidden max-w-md mx-auto shadow-inner"
            style={{ background: isLight ? '#F3EEE3' : '#16161C' }}
          >
            <motion.div
              className="h-3 rounded-full transition-all duration-300"
              style={{
                width: `${progress}%`,
                background: isLight
                  ? 'linear-gradient(90deg, #7A5C00 0%, #A67C00 50%, #D4AF37 100%)'
                  : 'linear-gradient(90deg, #A67C00 0%, #D4AF37 100%)',
              }}
            />
          </div>
        </motion.div>
      )}

      {/* ─── Error Notification ───────────────────────────────────────────────── */}
      {error && (
        <div
          className="card-depth p-4 rounded-xl flex items-start gap-3 my-4"
          style={{
            background: isLight ? '#fff1f2' : 'rgba(248, 113, 113, 0.1)',
            borderColor: isLight ? '#fecdd3' : 'rgba(248, 113, 113, 0.35)',
            color: isLight ? '#be123c' : '#fda4af',
          }}
        >
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" style={{ color: isLight ? '#DC2626' : '#F87171' }} />
          <div>
            <h4 className="text-sm font-bold">Processing Notice</h4>
            <p className="text-xs leading-relaxed">{error}</p>
          </div>
        </div>
      )}

      {/* ─── Processing Result Area ───────────────────────────────────────────── */}
      {result && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="card-depth p-6 space-y-6"
        >
          <div className="flex items-center justify-between pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="flex items-center gap-2.5">
              <CheckCircle className="w-6 h-6" style={{ color: isLight ? '#A67C00' : '#D4AF37' }} />
              <div>
                <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Ready for Download</h3>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>File processed and verified.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={resetAll}
              className="btn-ghost text-xs flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Process Another
            </button>
          </div>

          {/* Download card if file output was produced */}
          {result.file && (
            <div
              className="p-5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              style={{
                background: 'var(--bg-secondary)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div>
                <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{result.file.filename}</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  Size: {formatBytes(result.file.size)} • Type: {result.file.mimeType}
                </p>
                <p className="text-[11px] font-semibold mt-1" style={{ color: isLight ? '#A67C00' : '#D4AF37' }}>
                  Auto-expires in 60 minutes for your privacy.
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <a
                  href={result.file._isBlobUrl ? result.file.downloadUrl : (result.file.downloadUrl.startsWith('http') ? result.file.downloadUrl : `${apiBase}${result.file.downloadUrl}`)}
                  download={result.file.filename}
                  className="btn-primary text-xs py-2.5 px-5 flex items-center gap-2"
                >
                  <Download className="w-4 h-4" /> Download File
                </a>
                {!result.file._isBlobUrl && (
                  <button
                    type="button"
                    onClick={handleCleanup}
                    title="Immediately delete file from server"
                    className="btn-ghost text-xs p-2.5 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Result Image Preview with Before & After Comparison */}
          {result.file && result.file.mimeType?.startsWith('image/') && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase font-bold tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  {files[0]?.preview ? 'Before & After Comparison' : 'Output Preview'}
                </span>
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Checkerboard grid represents transparent areas
                </span>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                {files[0]?.preview && (
                  <div
                    className="rounded-xl p-3 border text-center"
                    style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-subtle)' }}
                  >
                    <p className="text-xs font-bold mb-2" style={{ color: 'var(--text-muted)' }}>Original File</p>
                    <div className="max-h-64 flex items-center justify-center overflow-hidden rounded-lg">
                      <img src={files[0].preview} alt="Original input" className="max-h-60 max-w-full object-contain" />
                    </div>
                    <p className="text-[11px] font-mono mt-2" style={{ color: 'var(--text-muted)' }}>
                      {formatBytes(files[0].size)}
                    </p>
                  </div>
                )}
                <div
                  className={`rounded-xl p-3 border text-center ${!files[0]?.preview ? 'sm:col-span-2' : ''}`}
                  style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-subtle)' }}
                >
                  <p className="text-xs font-bold mb-2" style={{ color: isLight ? '#A67C00' : '#D4AF37' }}>Processed Result</p>
                  <div
                    className="max-h-64 flex items-center justify-center overflow-hidden rounded-lg p-2"
                    style={{
                      backgroundImage:
                        'linear-gradient(45deg, rgba(0,0,0,0.08) 25%, transparent 25%), linear-gradient(-45deg, rgba(0,0,0,0.08) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(0,0,0,0.08) 75%), linear-gradient(-45deg, transparent 75%, rgba(0,0,0,0.08) 75%)',
                      backgroundSize: '16px 16px',
                      backgroundColor: isLight ? '#FFFFFF' : '#16161C',
                    }}
                  >
                    <img
                      src={result.file._isBlobUrl ? result.file.downloadUrl : (result.file.downloadUrl.startsWith('http') ? result.file.downloadUrl : `${apiBase}${result.file.downloadUrl}`)}
                      alt="Processed Result"
                      className="max-h-60 max-w-full object-contain rounded shadow-lg"
                    />
                  </div>
                  <p className="text-[11px] font-mono mt-2" style={{ color: isLight ? '#A67C00' : '#D4AF37' }}>
                    {formatBytes(result.file.size)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Structured metadata output */}
          {result.data && !result.data.summary && !result.data.keyPoints && !result.data.answer && (
            <div className="space-y-4">
              <h4 className="text-xs font-semibold uppercase text-muted">Inspected Metadata</h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {Object.entries(result.data).map(([key, val]) => {
                  if (typeof val === 'object' && val !== null) return null;
                  return (
                    <div key={key} className="p-3 rounded-lg bg-black/40 border border-white/10">
                      <p className="text-[11px] uppercase text-muted truncate">{key}</p>
                      <p className="text-sm font-semibold truncate text-white">{String(val)}</p>
                    </div>
                  );
                })}
              </div>

              {/* Palette swatches if present */}
              {Array.isArray(result.data.palette) && (
                <div>
                  <p className="text-xs font-semibold text-muted mb-2">Color Palette Swatches</p>
                  <div className="flex gap-2">
                    {result.data.palette.map((color) => (
                      <div
                        key={color}
                        className="w-10 h-10 rounded-lg border border-white/20 shadow-md flex items-center justify-center text-[10px] font-mono text-white/80"
                        style={{ backgroundColor: color }}
                        title={color}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* AI Intelligence result view */}
          {result.data && (result.data.summary || result.data.keyPoints || result.data.answer || result.data.questions) && (
            <div className="space-y-4">
              {result.data.notice && (
                <div className="p-3 bg-[var(--accent-soft)] border border-[var(--border-medium)] rounded-lg text-xs text-[var(--accent-highlight)]">
                  {result.data.notice}
                </div>
              )}

              {result.data.summary && (
                <div className="p-4 bg-black/40 rounded-xl border border-white/10 space-y-2">
                  <h4 className="text-xs font-bold uppercase text-[var(--accent-electric)]">Executive Summary</h4>
                  <p className="text-sm leading-relaxed text-white/90">{result.data.summary}</p>
                </div>
              )}

              {result.data.answer && (
                <div className="p-4 bg-black/40 rounded-xl border border-white/10 space-y-2">
                  <h4 className="text-xs font-bold uppercase text-[var(--accent-highlight)]">Answer</h4>
                  <p className="text-sm leading-relaxed text-white">{result.data.answer}</p>
                </div>
              )}

              {Array.isArray(result.data.keyPoints) && (
                <div className="p-4 bg-black/40 rounded-xl border border-white/10 space-y-2">
                  <h4 className="text-xs font-bold uppercase text-[var(--accent-electric)]">Key Takeaways</h4>
                  <ul className="list-disc list-inside space-y-1 text-sm text-white/90">
                    {result.data.keyPoints.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                </div>
              )}

              {Array.isArray(result.data.questions) && (
                <div className="p-4 bg-black/40 rounded-xl border border-white/10 space-y-3">
                  <h4 className="text-xs font-bold uppercase text-[var(--accent-highlight)]">Study Flashcards</h4>
                  {result.data.questions.map((q) => (
                    <div key={q.id} className="p-3 bg-white/5 rounded-lg border border-white/10">
                      <p className="text-xs font-bold text-white mb-1">Q: {q.question}</p>
                      <p className="text-xs text-muted">A: {q.answer}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Client Base64 Output */}
          {result.base64 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase font-semibold text-muted">Base64 Data URI</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(result.base64);
                    setCopied(true);
                    toast.success('Copied Base64 string to clipboard!');
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" /> {copied ? 'Copied!' : 'Copy to Clipboard'}
                </button>
              </div>
              <textarea
                readOnly
                value={result.base64}
                className="input-field w-full font-mono text-xs h-32 select-all"
              />
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
