"use client";

import { quantizeDescriptor } from "@/lib/ai-face-types";

interface FaceApiDetection {
  descriptor: Float32Array;
}

interface FaceApiTask {
  withFaceLandmarks(): {
    withFaceDescriptors(): Promise<FaceApiDetection[]>;
  };
}

interface FaceApiSingleTask {
  withFaceLandmarks(): {
    withFaceDescriptor(): Promise<FaceApiDetection | undefined>;
  };
}

interface FaceApiGlobal {
  nets: {
    ssdMobilenetv1: { isLoaded: boolean; loadFromUri(uri: string): Promise<void> };
    faceLandmark68Net: { isLoaded: boolean; loadFromUri(uri: string): Promise<void> };
    faceRecognitionNet: { isLoaded: boolean; loadFromUri(uri: string): Promise<void> };
  };
  SsdMobilenetv1Options: new (opts: { minConfidence?: number }) => unknown;
  detectAllFaces(input: HTMLImageElement | HTMLCanvasElement, options?: unknown): FaceApiTask;
  detectSingleFace(input: HTMLImageElement | HTMLCanvasElement, options?: unknown): FaceApiSingleTask;
}

declare global {
  interface Window {
    faceapi?: FaceApiGlobal;
  }
}

const SCRIPT_URLS = [
  "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.14/dist/face-api.js",
  "https://unpkg.com/@vladmandic/face-api@1.7.14/dist/face-api.js",
];

const MODEL_URIS = [
  "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.14/model",
  "https://unpkg.com/@vladmandic/face-api@1.7.14/model",
];

let initPromise: Promise<FaceApiGlobal> | null = null;

function injectScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing && window.faceapi) {
      resolve();
      return;
    }
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.crossOrigin = "anonymous";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(s);
  });
}

export async function loadBrowserFaceAi(
  onStatus?: (msg: string) => void
): Promise<FaceApiGlobal> {
  if (typeof window === "undefined") {
    throw new Error("Face AI only runs in browser.");
  }

  if (!initPromise) {
    initPromise = (async () => {
      if (!window.faceapi) {
        onStatus?.("Loading AI Face Engine...");
        let loaded = false;
        for (const url of SCRIPT_URLS) {
          try {
            await injectScript(url);
            if (window.faceapi) {
              loaded = true;
              break;
            }
          } catch {
            // Try fallback CDN
          }
        }
        if (!loaded || !window.faceapi) {
          initPromise = null;
          throw new Error("Could not load AI Face Engine. Check internet connection.");
        }
      }

      const api = window.faceapi;
      if (
        !api.nets.ssdMobilenetv1.isLoaded ||
        !api.nets.faceLandmark68Net.isLoaded ||
        !api.nets.faceRecognitionNet.isLoaded
      ) {
        onStatus?.("Downloading Neural Face Models (1-time cache)...");
        let modelsOk = false;
        for (const uri of MODEL_URIS) {
          try {
            await Promise.all([
              api.nets.ssdMobilenetv1.loadFromUri(uri),
              api.nets.faceLandmark68Net.loadFromUri(uri),
              api.nets.faceRecognitionNet.loadFromUri(uri),
            ]);
            modelsOk = true;
            break;
          } catch {
            // Try fallback CDN
          }
        }
        if (!modelsOk) {
          initPromise = null;
          throw new Error("Could not load Face AI models.");
        }
      }

      return api;
    })();
  }

  return initPromise;
}

export function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load photo for face scan"));
    img.src = src;
  });
}

export async function extractAllFacesFromUrl(
  imageUrl: string,
  minConfidence = 0.42
): Promise<number[][]> {
  const api = await loadBrowserFaceAi();
  const img = await loadHtmlImage(imageUrl);
  const options = new api.SsdMobilenetv1Options({ minConfidence });
  const results = await api
    .detectAllFaces(img, options)
    .withFaceLandmarks()
    .withFaceDescriptors();

  return results.map((r) => quantizeDescriptor(r.descriptor));
}

export async function extractSelfieDescriptorFromFile(
  file: File,
  onStatus?: (msg: string) => void
): Promise<number[]> {
  const api = await loadBrowserFaceAi(onStatus);
  onStatus?.("Analyzing your selfie...");

  const blobUrl = URL.createObjectURL(file);
  try {
    const img = await loadHtmlImage(blobUrl);
    // Resize huge camera selfies onto canvas for fast detection
    const maxDim = 960;
    let w = img.naturalWidth;
    let h = img.naturalHeight;
    if (w > maxDim || h > maxDim) {
      const s = maxDim / Math.max(w, h);
      w = Math.round(w * s);
      h = Math.round(h * s);
    }
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.drawImage(img, 0, 0, w, h);

    const options = new api.SsdMobilenetv1Options({ minConfidence: 0.35 });
    const detection = await api
      .detectSingleFace(canvas, options)
      .withFaceLandmarks()
      .withFaceDescriptor();

    if (!detection?.descriptor) {
      throw new Error(
        "No clear face detected in this selfie. Please try a well-lit front selfie."
      );
    }

    return quantizeDescriptor(detection.descriptor);
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}