export type CourseId = "computability" | "intelligence" | "algorithms";

export type ItemType =
  | "chapter"
  | "material"
  | "book"
  | "doctor"
  | "lecture"
  | "exam"
  | "resource"
  | "friend";

export interface ClassItem {
  id: string;
  created_at: string;
  course: CourseId | string;
  type: ItemType | string;
  parent: string | null;
  title: string;
  url: string | null;
  note: string | null;
  author: string | null;
  date: string | null;
}

export interface ItemPayload {
  course: CourseId;
  type: ItemType;
  parent: string | null;
  title: string;
  url: string | null;
  note: string | null;
  author: string | null;
  date: string | null;
}

export interface Course {
  id: CourseId;
  name: string;
  description: string;
}

export const COURSES: Record<CourseId, Course> = {
  computability: {
    id: "computability",
    name: "Computability",
    description:
      "Course materials, lecture updates, examination information, external resources, and student presentations for Computability."
  },
  intelligence: {
    id: "intelligence",
    name: "Intelligence",
    description:
      "Course materials, lecture updates, examination information, external resources, and student presentations for Intelligence."
  },
  algorithms: {
    id: "algorithms",
    name: "Algorithms",
    description:
      "Course materials, lecture updates, examination information, external resources, and student presentations for Algorithms."
  }
};

export const COURSE_ORDER: CourseId[] = [
  "computability",
  "intelligence",
  "algorithms"
];

export const DEFAULT_ITEMS: ClassItem[] = [
  {
    id: "default-doctor-computability",
    created_at: "2026-01-01T00:00:00.000Z",
    course: "computability",
    type: "doctor",
    parent: null,
    title: "Dr. Mohammed Abuelsoud",
    url: null,
    note: "Course doctor",
    author: null,
    date: null
  },
  {
    id: "default-book-computability",
    created_at: "2026-01-01T00:00:00.000Z",
    course: "computability",
    type: "book",
    parent: null,
    title:
      "Cutland, “Computability: An Introduction to Recursive Function Theory”",
    url: null,
    note: "Prescribed course book",
    author: null,
    date: null
  }
];

export function isCourseId(value: string): value is CourseId {
  return value === "computability" || value === "intelligence" || value === "algorithms";
}

export function normalizeText(value: string | null | undefined): string {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function mergeDefaults(items: ClassItem[]): ClassItem[] {
  const merged = [...items];

  for (const defaultItem of DEFAULT_ITEMS) {
    const exists = merged.some(
      (item) =>
        item.course === defaultItem.course &&
        item.type === defaultItem.type &&
        normalizeText(item.title) === normalizeText(defaultItem.title)
    );

    if (!exists) {
      merged.push({ ...defaultItem });
    }
  }

  return merged;
}

export function safeUrl(value: string | null | undefined): string {
  const url = String(value || "").trim();
  if (!url) return "";

  if (
    /^data:(application\/pdf|application\/zip|application\/x-zip-compressed|application\/msword|application\/vnd\.openxmlformats-officedocument\.[a-z0-9.-]+|application\/vnd\.ms-powerpoint|application\/vnd\.ms-excel|image\/(png|jpeg|gif|webp)|text\/plain);base64,[a-z0-9+/=\s]+$/i.test(
      url
    )
  ) {
    return url;
  }

  try {
    const parsed = new URL(url);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
  } catch {
    return "";
  }

  return "";
}

export function validateUserUrl(value: string): string {
  let url = value.trim();
  if (!url) return "";

  if (/^www\./i.test(url)) {
    url = `https://${url}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("Please enter a valid link beginning with https:// or http://.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(
      "Only web links beginning with https:// or http:// are permitted."
    );
  }

  if (url.length > 2048) {
    throw new Error("The link is too long. Please shorten it and try again.");
  }

  return parsed.href;
}

export function parseDateOnly(value: string | null | undefined): Date | null {
  if (!value) return null;

  const match = String(value).slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

export function formatDate(value: string | null | undefined): string {
  const date = parseDateOnly(value);
  if (!date) return "";

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(date);
}

export function daysRemaining(value: string | null | undefined): number | null {
  const date = parseDateOnly(value);
  if (!date) return null;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((date.getTime() - today.getTime()) / 86400000);
}

export function daysLabel(days: number): { strong: string; span: string } {
  if (days === 0) return { strong: "Today", span: "examination day" };
  if (days === 1) return { strong: "Tomorrow", span: "1 day remaining" };
  return { strong: String(days), span: "days remaining" };
}

export function createdTime(item: ClassItem): number {
  const time = Date.parse(item.created_at || "");
  return Number.isNaN(time) ? 0 : time;
}

export function sortByCreatedDesc(items: ClassItem[]): ClassItem[] {
  return [...items].sort((a, b) => createdTime(b) - createdTime(a));
}

export function sortByCreatedAsc(items: ClassItem[]): ClassItem[] {
  return [...items].sort((a, b) => createdTime(a) - createdTime(b));
}

export function sortByTitle(items: ClassItem[]): ClassItem[] {
  return [...items].sort((a, b) =>
    String(a.title || "").localeCompare(String(b.title || ""), undefined, {
      sensitivity: "base"
    })
  );
}

export function initials(name: string): string {
  const cleaned = String(name || "")
    .replace(/^(dr|prof|professor)\.?\s+/i, "")
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);

  if (!parts.length) return "MC";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes)) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function titleFromFileName(fileName: string): string {
  const withoutExtension = fileName.replace(/\.[^.]+$/, "");
  const cleaned = withoutExtension
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return cleaned || "Course Material";
}
