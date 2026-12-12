import {
  mergeDefaults,
  type ClassItem,
  type CourseId,
  type ItemPayload,
  type ItemType
} from "./site-data";

const SUPABASE_URL = String(process.env.NEXT_PUBLIC_SUPABASE_URL || "")
  .trim()
  .replace(/\/+$/, "");
const SUPABASE_ANON_KEY = String(
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ""
).trim();

export const DEMO_MODE = !SUPABASE_URL || !SUPABASE_ANON_KEY;
export const PARTIAL_CONFIG = Boolean(SUPABASE_URL) !== Boolean(SUPABASE_ANON_KEY);

export const MAX_LIVE_FILE_SIZE = 50 * 1024 * 1024;
export const MAX_DEMO_FILE_SIZE = 1.5 * 1024 * 1024;
export const MAX_BULK_FILES = 100;

const DEMO_STORAGE_KEY = "master-class-2026-demo-items-v1";
const AUTHOR_STORAGE_KEY = "master-class-2026-author-name";

const ALLOWED_EXTENSIONS = new Set([
  "pdf",
  "ppt",
  "pptx",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "png",
  "jpg",
  "jpeg",
  "gif",
  "webp",
  "zip",
  "txt"
]);

export function getRememberedAuthor(): string {
  try {
    return localStorage.getItem(AUTHOR_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export function rememberAuthor(name: string): void {
  if (!name) return;

  try {
    localStorage.setItem(AUTHOR_STORAGE_KEY, name);
  } catch {
    // A submission can still proceed when browser storage is unavailable.
  }
}

function readDemoItems(): ClassItem[] {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ClassItem[]) : [];
  } catch {
    return [];
  }
}

function writeDemoItems(items: ClassItem[]): void {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(items));
  } catch {
    throw new Error(
      "The browser could not save this item. Demonstration storage may be full; please use smaller files or configure Supabase."
    );
  }
}

function supabaseHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    ...extra
  };
}

async function readResponseError(response: Response, fallback: string): Promise<Error> {
  let detail = "";

  try {
    const text = await response.text();
    if (text) {
      try {
        const json = JSON.parse(text) as Record<string, unknown>;
        detail = String(
          json.message || json.error_description || json.error || json.hint || ""
        );
      } catch {
        detail = text.slice(0, 240);
      }
    }
  } catch {
    detail = "";
  }

  return new Error(detail ? `${fallback} ${detail}` : fallback);
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 20000
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error(
        "The request timed out. Please check the connection and try again."
      );
    }

    throw new Error(
      "The website could not connect to the database. Please check the connection and try again."
    );
  } finally {
    window.clearTimeout(timer);
  }
}

export async function loadItems(): Promise<ClassItem[]> {
  if (DEMO_MODE) {
    return mergeDefaults(readDemoItems());
  }

  const response = await fetchWithTimeout(
    `${SUPABASE_URL}/rest/v1/items?select=*&order=created_at.desc`,
    {
      method: "GET",
      headers: supabaseHeaders({ Accept: "application/json" })
    }
  );

  if (!response.ok) {
    throw await readResponseError(response, "The class records could not be loaded.");
  }

  const data: unknown = await response.json();
  return mergeDefaults(Array.isArray(data) ? (data as ClassItem[]) : []);
}

export async function insertItem(payload: ItemPayload): Promise<ClassItem> {
  if (DEMO_MODE) {
    const existing = readDemoItems();
    const item: ClassItem = {
      id:
        window.crypto && typeof window.crypto.randomUUID === "function"
          ? window.crypto.randomUUID()
          : `demo-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      created_at: new Date().toISOString(),
      ...payload
    };

    existing.push(item);
    writeDemoItems(existing);
    return item;
  }

  const response = await fetchWithTimeout(
    `${SUPABASE_URL}/rest/v1/items`,
    {
      method: "POST",
      headers: supabaseHeaders({
        "Content-Type": "application/json",
        Accept: "application/json",
        Prefer: "return=representation"
      }),
      body: JSON.stringify(payload)
    },
    30000
  );

  if (!response.ok) {
    throw await readResponseError(response, "The record could not be saved.");
  }

  const data: unknown = await response.json();
  if (Array.isArray(data) && data.length) {
    return data[0] as ClassItem;
  }

  return {
    id: `saved-${Date.now()}`,
    created_at: new Date().toISOString(),
    ...payload
  };
}

export function validateFile(file: File | null | undefined): asserts file is File {
  if (!file) {
    throw new Error("Please choose a file to upload.");
  }

  const extension = String(file.name || "").split(".").pop()?.toLowerCase() || "";

  if (!ALLOWED_EXTENSIONS.has(extension)) {
    throw new Error(
      `“${file.name}” is not an accepted file type. Please upload PDF, PowerPoint, Word, Excel, image, ZIP, or text files.`
    );
  }

  const maxSize = DEMO_MODE ? MAX_DEMO_FILE_SIZE : MAX_LIVE_FILE_SIZE;

  if (file.size > maxSize) {
    throw new Error(
      DEMO_MODE
        ? `“${file.name}” exceeds the demonstration-mode limit of 1.5 MB. Please choose a smaller file or configure Supabase for uploads up to 50 MB per file.`
        : `“${file.name}” exceeds the maximum upload size of 50 MB. Please compress it, divide it, or upload it through an external link.`
    );
  }

  if (file.size === 0) {
    throw new Error(`“${file.name}” is empty. Please choose another file.`);
  }
}

function readDemoFile(
  file: File,
  onProgress: (percent: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 88));
      }
    };

    reader.onload = () => {
      onProgress(92);
      resolve(String(reader.result || ""));
    };

    reader.onerror = () => {
      reject(new Error(`“${file.name}” could not be read. Please try again.`));
    };

    reader.readAsDataURL(file);
  });
}

function sanitizeFileName(name: string): string {
  const parts = String(name || "file").split(".");
  const extension = parts.length > 1 ? parts.pop()?.toLowerCase() || "" : "";
  const base =
    parts
      .join(".")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 90) || "file";

  return extension ? `${base}.${extension}` : base;
}

function uploadToSupabase(
  file: File,
  course: CourseId,
  type: ItemType,
  onProgress: (percent: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const randomPart =
      window.crypto && typeof window.crypto.randomUUID === "function"
        ? window.crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

    const path = `${course}/${type}/${Date.now()}-${randomPart}-${sanitizeFileName(
      file.name
    )}`;
    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    const uploadUrl = `${SUPABASE_URL}/storage/v1/object/materials/${encodedPath}`;
    const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/materials/${encodedPath}`;

    const xhr = new XMLHttpRequest();
    xhr.open("POST", uploadUrl, true);
    xhr.timeout = 10 * 60 * 1000;
    xhr.setRequestHeader("apikey", SUPABASE_ANON_KEY);
    xhr.setRequestHeader("Authorization", `Bearer ${SUPABASE_ANON_KEY}`);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 88));
      } else {
        onProgress(55);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(92);
        resolve(publicUrl);
        return;
      }

      let detail = "";
      try {
        const json = JSON.parse(xhr.responseText || "{}") as Record<string, unknown>;
        detail = String(json.message || json.error || json.error_description || "");
      } catch {
        detail = String(xhr.responseText || "").slice(0, 240);
      }

      reject(
        new Error(
          `“${file.name}” could not be uploaded.${
            detail ? ` ${detail}` : " Please try again."
          }`
        )
      );
    };

    xhr.onerror = () => {
      reject(
        new Error(
          `“${file.name}” could not be uploaded because the storage service could not be reached. Please check the connection and try again.`
        )
      );
    };

    xhr.ontimeout = () => {
      reject(
        new Error(
          `The upload of “${file.name}” timed out. Please check the connection and try again.`
        )
      );
    };

    xhr.send(file);
  });
}

export async function uploadFile(
  file: File,
  course: CourseId,
  type: ItemType,
  onProgress: (percent: number) => void
): Promise<string> {
  validateFile(file);

  if (DEMO_MODE) {
    return readDemoFile(file, onProgress);
  }

  return uploadToSupabase(file, course, type, onProgress);
}
