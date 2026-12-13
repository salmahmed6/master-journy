"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
  type ReactNode
} from "react";
import {
  COURSE_ORDER,
  COURSES,
  createdTime,
  daysLabel,
  daysRemaining,
  formatDate,
  formatFileSize,
  initials,
  normalizeText,
  parseDateOnly,
  safeUrl,
  sortByCreatedAsc,
  sortByCreatedDesc,
  sortByTitle,
  titleFromFileName,
  validateUserUrl,
  type ClassItem,
  type CourseId,
  type ItemType
} from "@/lib/site-data";
import {
  DEMO_MODE,
  MAX_BULK_FILES,
  PARTIAL_CONFIG,
  getRememberedAuthor,
  insertItem,
  loadItems,
  rememberAuthor,
  uploadFile,
  validateFile
} from "@/lib/storage";

type ResourceMode = "none" | "link" | "file";

type ModalState =
  | {
      kind: "single";
      type: ItemType;
      course: CourseId;
      parent: string;
      chapterTitle?: string;
    }
  | {
      kind: "bulk";
      course: CourseId;
      parent: string;
      chapterTitle: string;
    }
  | null;

interface FormDefinition {
  title: string;
  intro: string;
  titleLabel: string;
  titlePlaceholder: string;
  authorLabel: string;
  authorRequired: boolean;
  noteLabel: string;
  notePlaceholder: string;
  noteRequired?: boolean;
  resource: "none" | "optional" | "required";
  date: "none" | "optional" | "required";
  dateLabel?: string;
  submitLabel: string;
}

interface BulkResult {
  name: string;
  status: "success" | "failure";
  message: string;
}

const FORM_DEFINITIONS: Record<ItemType, FormDefinition> = {
  doctor: {
    title: "Add a Doctor",
    intro: "Please enter the doctor’s full name and any relevant academic information.",
    titleLabel: "Doctor’s full name",
    titlePlaceholder: "Example: Dr. Full Name",
    authorLabel: "Submitted by",
    authorRequired: false,
    noteLabel: "Academic title, office hours, or note",
    notePlaceholder: "Optional",
    resource: "none",
    date: "none",
    submitLabel: "Publish Doctor"
  },
  book: {
    title: "Add a Book",
    intro: "Please enter the book title. A link or file may be added when available.",
    titleLabel: "Book title",
    titlePlaceholder: "Enter the full book title",
    authorLabel: "Submitted by",
    authorRequired: false,
    noteLabel: "Author, edition, or note",
    notePlaceholder: "Optional",
    resource: "optional",
    date: "none",
    submitLabel: "Publish Book"
  },
  chapter: {
    title: "Add a Chapter",
    intro:
      "Please create a chapter under which related materials and links will be organized.",
    titleLabel: "Chapter name",
    titlePlaceholder: "Example: Chapter 1 — Introduction",
    authorLabel: "Submitted by",
    authorRequired: false,
    noteLabel: "Chapter description",
    notePlaceholder: "Briefly describe the topics covered in this chapter",
    noteRequired: true,
    resource: "none",
    date: "none",
    submitLabel: "Publish Chapter"
  },
  material: {
    title: "Add Material",
    intro: "Please provide a clear title and either a link or an uploaded file.",
    titleLabel: "Material title",
    titlePlaceholder: "Example: Lecture slides, summary, or exercises",
    authorLabel: "Uploader’s name",
    authorRequired: true,
    noteLabel: "Note",
    notePlaceholder: "Optional guidance for classmates",
    resource: "required",
    date: "none",
    submitLabel: "Publish Material"
  },
  lecture: {
    title: "Add a Lecture Update",
    intro:
      "Please publish the offline lecture file, lecture update, online lecture link, or recording for the class.",
    titleLabel: "Lecture title",
    titlePlaceholder: "Example: Offline Lecture — Chapter 3",
    authorLabel: "Posted by",
    authorRequired: true,
    noteLabel: "Note",
    notePlaceholder: "Optional details, instructions, or announcements",
    resource: "optional",
    date: "required",
    dateLabel: "Lecture date",
    submitLabel: "Publish Lecture Update"
  },
  exam: {
    title: "Add Examination Information",
    intro:
      "Please add an examination date, past examination paper, or related official information.",
    titleLabel: "Examination title",
    titlePlaceholder: "Example: Final examination or past examination paper",
    authorLabel: "Submitted by",
    authorRequired: false,
    noteLabel: "Note",
    notePlaceholder: "Optional venue, instructions, or additional information",
    resource: "optional",
    date: "optional",
    dateLabel: "Examination date",
    submitLabel: "Publish Examination Information"
  },
  resource: {
    title: "Add an External Resource",
    intro:
      "Please share a useful external resource for this course, such as a video playlist, website, or reference.",
    titleLabel: "Resource title",
    titlePlaceholder: "Example: Algorithms video playlist",
    authorLabel: "Submitted by",
    authorRequired: false,
    noteLabel: "Note",
    notePlaceholder: "Optional description of the resource",
    resource: "required",
    date: "none",
    submitLabel: "Publish Resource"
  },
  friend: {
    title: "Add a Student Presentation",
    intro: "Please share a past presentation by a classmate for the benefit of the class.",
    titleLabel: "Presentation title",
    titlePlaceholder: "Enter the presentation title",
    authorLabel: "Presenter’s name",
    authorRequired: true,
    noteLabel: "Note",
    notePlaceholder: "Optional description of the presentation",
    resource: "required",
    date: "none",
    submitLabel: "Publish Presentation"
  }
};

const SECTION_FOR_TYPE: Record<ItemType, string> = {
  doctor: "doctors",
  book: "books",
  chapter: "chapters",
  material: "chapters",
  lecture: "lectures",
  exam: "exams",
  resource: "resources",
  friend: "friends-journey"
};

function isOfflineLecture(item: ClassItem): boolean {
  return /\boffline\b/i.test(`${item.title} ${item.note || ""}`);
}

function ResourceLink({
  item,
  label,
  onDataUrl
}: {
  item: ClassItem;
  label: string;
  onDataUrl: (url: string) => void;
}) {
  const url = safeUrl(item.url);
  if (!url) return null;

  const isDataUrl = url.startsWith("data:");

  return (
    <div className="item-actions">
      <a
        className="btn btn-outline btn-small"
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={
          isDataUrl
            ? (event) => {
                event.preventDefault();
                onDataUrl(url);
              }
            : undefined
        }
      >
        {label} ↗
      </a>
    </div>
  );
}

function EmptyState({
  title,
  guidance,
  action
}: {
  title: string;
  guidance: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      <p>{guidance}</p>
      {action}
    </div>
  );
}

function SectionHeading({
  kicker,
  title,
  description,
  action
}: {
  kicker: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        <div className="section-kicker">{kicker}</div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}

export default function ClassWebsite({
  initialCourse
}: {
  initialCourse?: CourseId;
}) {
  const [items, setItems] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [modal, setModal] = useState<ModalState>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [progress, setProgress] = useState<{ percent: number; text: string } | null>(
    null
  );
  const [toast, setToast] = useState<{ title: string; message: string } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [dragging, setDragging] = useState(false);

  const [form, setForm] = useState({
    title: "",
    author: "",
    note: "",
    date: "",
    url: "",
    resourceMode: "none" as ResourceMode
  });
  const [singleFile, setSingleFile] = useState<File | null>(null);

  const [bulkAuthor, setBulkAuthor] = useState("");
  const [bulkNote, setBulkNote] = useState("");
  const [bulkFiles, setBulkFiles] = useState<File[]>([]);
  const [bulkResults, setBulkResults] = useState<BulkResult[]>([]);

  const toastTimer = useRef<number | null>(null);
  const bulkInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((title: string, message: string) => {
    if (toastTimer.current) {
      window.clearTimeout(toastTimer.current);
    }

    setToast({ title, message });
    toastTimer.current = window.setTimeout(() => setToast(null), 5600);
  }, []);

  const refresh = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setLoadError("");

    try {
      const loaded = await loadItems();
      setItems(loaded);
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "The class records could not be loaded. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh(false);
  }, [refresh]);

  useEffect(() => {
    if (!modal) {
      document.body.style.overflow = "";
      return;
    }

    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !submitting) {
        setModal(null);
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [modal, submitting]);

  const itemsFor = useCallback(
    (course: CourseId, type: ItemType) =>
      items.filter((item) => item.course === course && item.type === type),
    [items]
  );

  const courseCounts = useCallback(
    (course: CourseId) => ({
      chapters: itemsFor(course, "chapter").length,
      materials: itemsFor(course, "material").length,
      presentations: itemsFor(course, "friend").length
    }),
    [itemsFor]
  );

  const totals = useMemo(
    () => ({
      materials: items.filter((item) => item.type === "material").length,
      presentations: items.filter((item) => item.type === "friend").length,
      upcomingExams: items.filter((item) => {
        if (item.type !== "exam") return false;
        const days = daysRemaining(item.date);
        return days !== null && days >= 0;
      }).length
    }),
    [items]
  );

  const upcomingExams = useMemo(
    () =>
      items
        .filter((item) => item.type === "exam")
        .map((item) => ({ item, days: daysRemaining(item.date) }))
        .filter(
          (entry): entry is { item: ClassItem; days: number } =>
            entry.days !== null && entry.days >= 0
        )
        .sort((a, b) => a.days - b.days || createdTime(b.item) - createdTime(a.item)),
    [items]
  );

  const latestLectures = useMemo(
    () =>
      items
        .filter((item) => item.type === "lecture")
        .sort((a, b) => {
          const dateA = parseDateOnly(a.date);
          const dateB = parseDateOnly(b.date);
          return (
            (dateB ? dateB.getTime() : 0) - (dateA ? dateA.getTime() : 0) ||
            createdTime(b) - createdTime(a)
          );
        })
        .slice(0, 6),
    [items]
  );

  function scrollToSection(id: string) {
    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  function openSingle(
    type: ItemType,
    course: CourseId,
    parent = "",
    chapterTitle?: string
  ) {
    const definition = FORM_DEFINITIONS[type];
    setForm({
      title: "",
      author: getRememberedAuthor(),
      note: "",
      date: "",
      url: "",
      resourceMode:
        definition.resource === "required"
          ? "link"
          : definition.resource === "optional"
            ? "none"
            : "none"
    });
    setSingleFile(null);
    setFormError("");
    setProgress(null);
    setModal({ kind: "single", type, course, parent, chapterTitle });
  }

  function openBulk(course: CourseId, parent: string, chapterTitle: string) {
    setBulkAuthor(getRememberedAuthor());
    setBulkNote("");
    setBulkFiles([]);
    setBulkResults([]);
    setFormError("");
    setProgress(null);
    setDragging(false);
    setModal({ kind: "bulk", course, parent, chapterTitle });
  }

  function closeModal() {
    if (!submitting) {
      setModal(null);
    }
  }

  function openDataUrl(dataUrl: string) {
    try {
      const commaIndex = dataUrl.indexOf(",");
      const header = dataUrl.slice(0, commaIndex);
      const base64 = dataUrl.slice(commaIndex + 1);
      const mimeMatch = header.match(/^data:([^;]+);base64$/i);
      const mime = mimeMatch ? mimeMatch[1] : "application/octet-stream";
      const binary = window.atob(base64);
      const bytes = new Uint8Array(binary.length);

      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }

      const blob = new Blob([bytes], { type: mime });
      const objectUrl = URL.createObjectURL(blob);
      const opened = window.open(objectUrl, "_blank", "noopener,noreferrer");

      if (!opened) {
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = "master-class-material";
        document.body.appendChild(link);
        link.click();
        link.remove();
      }

      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
    } catch {
      showToast(
        "File Could Not Be Opened",
        "The demonstration file could not be opened in this browser."
      );
    }
  }

  async function handleSingleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!modal || modal.kind !== "single" || submitting) return;

    const definition = FORM_DEFINITIONS[modal.type];
    const title = form.title.trim();
    const author = form.author.trim();
    const note = form.note.trim();
    const date = form.date.trim();

    setFormError("");

    try {
      if (!title) throw new Error("Please enter the required title or name.");
      if (title.length > 180) {
        throw new Error("The title is too long. Please shorten it and try again.");
      }
      if (definition.authorRequired && !author) {
        throw new Error("Please enter the required name.");
      }
      if (author.length > 100) {
        throw new Error("The name is too long. Please shorten it and try again.");
      }
      if (definition.noteRequired && !note) {
        throw new Error("Please enter the chapter description.");
      }
      if (note.length > 1200) {
        throw new Error("The note is too long. Please shorten it and try again.");
      }
      if (definition.date === "required" && !date) {
        throw new Error("Please select the lecture date.");
      }
      if (date && !parseDateOnly(date)) {
        throw new Error("Please select a valid date.");
      }
      if (definition.resource === "required" && form.resourceMode === "none") {
        throw new Error("Please add either a link or an uploaded file.");
      }

      let url: string | null = null;

      if (form.resourceMode === "link") {
        if (!form.url.trim()) {
          throw new Error("Please enter a link, or choose another option.");
        }
        url = validateUserUrl(form.url);
      }

      if (form.resourceMode === "file") {
        validateFile(singleFile);
      }

      setSubmitting(true);
      setProgress({
        percent: 4,
        text:
          form.resourceMode === "file"
            ? "Preparing the file upload…"
            : "Preparing the submission…"
      });

      if (form.resourceMode === "file" && singleFile) {
        url = await uploadFile(singleFile, modal.course, modal.type, (percent) =>
          setProgress({ percent, text: "Uploading the selected file…" })
        );
      } else {
        setProgress({ percent: 45, text: "Validating the submission…" });
      }

      setProgress({ percent: 94, text: "Saving the record…" });

      try {
        await insertItem({
          course: modal.course,
          type: modal.type,
          parent: modal.type === "material" ? modal.parent : null,
          title,
          url,
          note: note || null,
          author: author || null,
          date: definition.date === "none" ? null : date || null
        });
      } catch (error) {
        if (form.resourceMode === "file" && !DEMO_MODE) {
          throw new Error(
            `The file was uploaded, but the class record could not be saved. ${
              error instanceof Error ? error.message : "Please try again."
            } Please inform the administrator if the problem continues.`
          );
        }
        throw error;
      }

      rememberAuthor(author);
      setProgress({ percent: 100, text: "Submission complete." });
      setSubmitting(false);
      setModal(null);
      showToast(
        "Submission Published",
        DEMO_MODE
          ? "The item has been saved in this browser’s demonstration data."
          : "The item is now visible to all visitors."
      );

      await refresh(false);
      window.setTimeout(() => scrollToSection(SECTION_FOR_TYPE[modal.type]), 80);
    } catch (error) {
      setSubmitting(false);
      setFormError(
        error instanceof Error
          ? error.message
          : "The submission could not be completed. Please try again."
      );
    }
  }

  function addBulkFiles(incoming: File[]) {
    setFormError("");
    setBulkResults([]);

    setBulkFiles((current) => {
      const merged = [...current];

      for (const file of incoming) {
        const exists = merged.some(
          (existing) =>
            existing.name === file.name &&
            existing.size === file.size &&
            existing.lastModified === file.lastModified
        );

        if (!exists) merged.push(file);
      }

      if (merged.length > MAX_BULK_FILES) {
        setFormError(
          `A maximum of ${MAX_BULK_FILES} files may be uploaded in one batch. Please divide the materials into smaller batches.`
        );
        return merged.slice(0, MAX_BULK_FILES);
      }

      return merged;
    });
  }

  function handleBulkDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    addBulkFiles(Array.from(event.dataTransfer.files || []));
  }

  async function handleBulkSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!modal || modal.kind !== "bulk" || submitting) return;

    const author = bulkAuthor.trim();
    const note = bulkNote.trim();
    setFormError("");
    setBulkResults([]);

    try {
      if (!author) {
        throw new Error("Please enter the uploader’s name.");
      }
      if (author.length > 100) {
        throw new Error("The uploader’s name is too long. Please shorten it and try again.");
      }
      if (note.length > 1200) {
        throw new Error("The common note is too long. Please shorten it and try again.");
      }
      if (!bulkFiles.length) {
        throw new Error("Please choose at least one material file.");
      }
      if (bulkFiles.length > MAX_BULK_FILES) {
        throw new Error(
          `A maximum of ${MAX_BULK_FILES} files may be uploaded in one batch.`
        );
      }

      const validationErrors: string[] = [];
      for (const file of bulkFiles) {
        try {
          validateFile(file);
        } catch (error) {
          validationErrors.push(
            error instanceof Error ? error.message : `“${file.name}” is not valid.`
          );
        }
      }

      if (validationErrors.length) {
        throw new Error(
          `Please remove or replace the following files before uploading:\n${validationErrors.join(
            "\n"
          )}`
        );
      }

      setSubmitting(true);

      const results: BulkResult[] = [];
      const failedFiles: File[] = [];
      let successCount = 0;

      for (let index = 0; index < bulkFiles.length; index += 1) {
        const file = bulkFiles[index];

        setProgress({
          percent: Math.round((index / bulkFiles.length) * 100),
          text: `Uploading ${index + 1} of ${bulkFiles.length}: ${file.name}`
        });

        try {
          const url = await uploadFile(file, modal.course, "material", (percent) => {
            const overall = Math.round(
              ((index + percent / 100) / bulkFiles.length) * 100
            );
            setProgress({
              percent: overall,
              text: `Uploading ${index + 1} of ${bulkFiles.length}: ${file.name}`
            });
          });

          await insertItem({
            course: modal.course,
            type: "material",
            parent: modal.parent,
            title: titleFromFileName(file.name).slice(0, 180),
            url,
            note: note || null,
            author,
            date: null
          });

          successCount += 1;
          results.push({
            name: file.name,
            status: "success",
            message: "Uploaded and published successfully."
          });
        } catch (error) {
          failedFiles.push(file);
          results.push({
            name: file.name,
            status: "failure",
            message:
              error instanceof Error
                ? error.message
                : "The file could not be uploaded. Please try again."
          });
        }

        setBulkResults([...results]);
      }

      if (successCount > 0) {
        rememberAuthor(author);
      }

      setProgress({
        percent: 100,
        text:
          failedFiles.length === 0
            ? "Bulk upload complete."
            : "Bulk upload finished with some files requiring attention."
      });

      await refresh(false);
      setSubmitting(false);

      if (failedFiles.length === 0) {
        setModal(null);
        showToast(
          "Materials Published",
          DEMO_MODE
            ? `${successCount} material file(s) have been saved in this browser’s demonstration data.`
            : `${successCount} material file(s) are now visible to all visitors.`
        );
        window.setTimeout(() => scrollToSection("chapters"), 80);
      } else {
        setBulkFiles(failedFiles);
        setFormError(
          `${successCount} file(s) were published successfully. ${failedFiles.length} file(s) could not be uploaded and remain selected below so that they may be corrected and retried without duplicating the successful files.`
        );
        showToast(
          "Bulk Upload Partly Complete",
          `${successCount} file(s) succeeded and ${failedFiles.length} file(s) require attention.`
        );
      }
    } catch (error) {
      setSubmitting(false);
      setFormError(
        error instanceof Error
          ? error.message
          : "The bulk upload could not be completed. Please try again."
      );
    }
  }

  function addButton(
    type: ItemType,
    course: CourseId,
    label: string,
    parent = "",
    chapterTitle?: string
  ) {
    return (
      <button
        className="btn btn-primary btn-small"
        type="button"
        onClick={() => openSingle(type, course, parent, chapterTitle)}
      >
        + {label}
      </button>
    );
  }

  function submittedBy(item: ClassItem) {
    return item.author ? (
      <div className="meta">Submitted by {item.author}</div>
    ) : null;
  }

  function matchesSearch(item: ClassItem, query: string) {
    if (!query) return true;
    const haystack = normalizeText(
      [item.title, item.note, item.author, item.date].filter(Boolean).join(" ")
    );
    return haystack.includes(query);
  }

  function renderHeader() {
    return (
      <header className="site-header">
        <div className="header-inner">
          <Link className="brand" href="/" aria-label="Master Class 2026 home">
            <span className="crest" aria-hidden="true">
              MU
            </span>
            <span className="brand-text">
              <strong>Master Class 2026</strong>
              <span>Mansoura University</span>
            </span>
          </Link>

          <nav className="main-nav" aria-label="Main navigation">
            <Link href="/" className={!initialCourse ? "active" : undefined}>
              Home
            </Link>
            {COURSE_ORDER.map((courseId) => (
              <Link
                key={courseId}
                href={`/courses/${courseId}`}
                className={initialCourse === courseId ? "active" : undefined}
                aria-current={initialCourse === courseId ? "page" : undefined}
              >
                {COURSES[courseId].name}
              </Link>
            ))}
          </nav>
        </div>
      </header>
    );
  }

  function renderFooter() {
    return (
      <footer className="site-footer">
        <div className="footer-inner">
          <div>
            <h2>Master Class 2026</h2>
            <p>
              The official class website for the Master’s in Computer Science program at
              Mansoura University. Course materials and class updates are shared here for
              educational purposes.
            </p>
          </div>

          <nav className="footer-links" aria-label="Footer navigation">
            <Link href="/">Home</Link>
            {COURSE_ORDER.map((courseId) => (
              <Link key={courseId} href={`/courses/${courseId}`}>
                {COURSES[courseId].name}
              </Link>
            ))}
          </nav>
        </div>

        <div className="footer-bottom">
          <div className="footer-bottom-inner">
            <span>Master Class 2026 · Mansoura University</span>
            <span>
              Please verify official announcements through the university’s official
              channels.
            </span>
          </div>
        </div>
      </footer>
    );
  }

  function renderHome() {
    return (
      <>
        <section className="hero">
          <div className="hero-content">
            <div className="eyebrow">
              Mansoura University · Master’s in Computer Science
            </div>
            <h1>Master Class 2026</h1>
            <p>
              Welcome to the official class website. This platform brings together course
              materials, lecture and online-lecture updates, final examination dates, and
              presentations shared by classmates in one organized place.
            </p>
            <div className="hero-actions">
              <button
                className="btn btn-gold"
                type="button"
                onClick={() => scrollToSection("courses")}
              >
                View This Semester’s Courses
              </button>
              <button
                className="btn btn-light"
                type="button"
                onClick={() => scrollToSection("examination-timeline")}
              >
                Final Examinations Timeline
              </button>
              <button
                className="btn btn-light"
                type="button"
                onClick={() => void refresh()}
              >
                Refresh Records
              </button>
            </div>
          </div>
        </section>

        <section className="stats-strip" aria-label="Class website summary">
          <div className="stat-card">
            <strong>3</strong>
            <span>Courses this semester</span>
          </div>
          <div className="stat-card">
            <strong>{totals.materials}</strong>
            <span>Shared materials</span>
          </div>
          <div className="stat-card">
            <strong>{totals.presentations}</strong>
            <span>Student presentations</span>
          </div>
          <div className="stat-card">
            <strong>{totals.upcomingExams}</strong>
            <span>Upcoming final examinations</span>
          </div>
        </section>

        <section className="section" id="courses">
          <SectionHeading
            kicker="Current Semester"
            title="Courses"
            description="Please select a course to view its doctors, books, chapters, materials, lecture updates, examinations, and classmates’ presentations."
          />

          <div className="course-grid">
            {COURSE_ORDER.map((courseId, index) => {
              const course = COURSES[courseId];
              const counts = courseCounts(courseId);

              return (
                <article className="course-card" key={courseId}>
                  <div className="course-number">Course {index + 1} of 3</div>
                  <h3>{course.name}</h3>
                  <p>{course.description}</p>

                  <div
                    className="count-row"
                    aria-label={`${course.name} record counts`}
                  >
                    <div className="count-box">
                      <strong>{counts.chapters}</strong>
                      <span>Chapters</span>
                    </div>
                    <div className="count-box">
                      <strong>{counts.materials}</strong>
                      <span>Materials</span>
                    </div>
                    <div className="count-box">
                      <strong>{counts.presentations}</strong>
                      <span>Student presentations</span>
                    </div>
                  </div>

                  <Link className="btn btn-primary" href={`/courses/${courseId}`}>
                    Enter {course.name}
                  </Link>
                </article>
              );
            })}
          </div>
        </section>

        <section className="section" id="examination-timeline">
          <div className="two-column">
            <div className="panel">
              <div className="panel-heading">
                <div>
                  <div className="section-kicker">Examinations</div>
                  <h3>Final Examinations Timeline</h3>
                  <p>Upcoming examinations across all courses, arranged by date.</p>
                </div>
              </div>

              {upcomingExams.length ? (
                <div className="timeline">
                  {upcomingExams.map(({ item, days }) => {
                    const date = parseDateOnly(item.date);
                    const label = daysLabel(days);
                    const course = COURSES[item.course as CourseId];

                    return (
                      <article className="timeline-item" key={item.id}>
                        <div className="date-block" aria-label={formatDate(item.date)}>
                          <strong>{date?.getDate()}</strong>
                          <span>
                            {date
                              ? `${new Intl.DateTimeFormat("en-GB", {
                                  month: "short"
                                }).format(date)} ${date.getFullYear()}`
                              : ""}
                          </span>
                        </div>

                        <div>
                          <span className="badge badge-gold">
                            {course ? course.name : item.course}
                          </span>
                          <h4>{item.title}</h4>
                          <div className="meta">{formatDate(item.date)}</div>
                          {item.note ? <p className="note">{item.note}</p> : null}
                          <ResourceLink
                            item={item}
                            label="Open Examination Resource"
                            onDataUrl={openDataUrl}
                          />
                        </div>

                        <div className="days-pill">
                          <strong>{label.strong}</strong>
                          <span>{label.span}</span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  title="No Upcoming Examinations Have Been Published"
                  guidance="Final examination dates will appear here when they are added to a course page. Past examinations are not shown in this timeline."
                />
              )}
            </div>

            <div className="panel">
              <div className="panel-heading">
                <div>
                  <div className="section-kicker">Lecture Updates</div>
                  <h3>Latest Lectures</h3>
                  <p>The six most recent lecture updates across all courses.</p>
                </div>
              </div>

              {latestLectures.length ? (
                <div className="list">
                  {latestLectures.map((item) => {
                    const course = COURSES[item.course as CourseId];

                    return (
                      <article className="list-item" key={item.id}>
                        <div className="list-item-top">
                          <span className="badge">
                            {course ? course.name : item.course}
                          </span>
                          <span className="meta">{formatDate(item.date)}</span>
                        </div>
                        <h4>{item.title}</h4>
                        {item.author ? (
                          <div className="meta">Posted by {item.author}</div>
                        ) : null}
                        {item.note ? <p className="note">{item.note}</p> : null}
                        <ResourceLink
                          item={item}
                          label={
                            isOfflineLecture(item)
                              ? "Open Lecture File"
                              : "Open Lecture Link or Recording"
                          }
                          onDataUrl={openDataUrl}
                        />
                      </article>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  title="No Lecture Updates Have Been Published"
                  guidance="Offline lecture files, lecture announcements, online lecture links, and recordings will appear here when they are added to a course page."
                />
              )}
            </div>
          </div>
        </section>

        <section className="section" id="about">
          <div className="about-panel">
            <div>
              <div className="eyebrow">About the Class Website</div>
              <h2>A Shared Academic Record for the Class</h2>
              <p>
                Master Class 2026 has been established to support organized collaboration
                among classmates throughout the Master’s in Computer Science program at
                Mansoura University.
              </p>
              <p>
                Class members and visitors may contribute materials, lecture updates,
                examination information, and presentations without logging in.
                Contributions should be accurate, clearly titled, and relevant to the
                selected course.
              </p>
              <p>
                There is no public deletion facility. When an item requires removal, it is
                removed by the website administrator through the database dashboard.
              </p>
            </div>

            <div className="about-points">
              <div className="about-point">
                <strong>Course Materials</strong>
                <span>
                  Chapters, links, files, books, and study resources are organized by
                  course.
                </span>
              </div>
              <div className="about-point">
                <strong>Bulk Uploads</strong>
                <span>
                  Many material files may be uploaded together under the appropriate
                  chapter.
                </span>
              </div>
              <div className="about-point">
                <strong>Friends’ Journey</strong>
                <span>
                  Past presentations by classmates are preserved for reference and shared
                  learning.
                </span>
              </div>
            </div>
          </div>
        </section>
      </>
    );
  }

  function renderCourse(courseId: CourseId) {
    const course = COURSES[courseId];
    const counts = courseCounts(courseId);
    const query = normalizeText(searchQuery);

    const allDoctors = sortByTitle(itemsFor(courseId, "doctor"));
    const allBooks = sortByTitle(itemsFor(courseId, "book"));
    const allChapters = sortByCreatedAsc(itemsFor(courseId, "chapter"));
    const allLectures = itemsFor(courseId, "lecture").sort((a, b) => {
      const dateA = parseDateOnly(a.date);
      const dateB = parseDateOnly(b.date);
      return (
        (dateB ? dateB.getTime() : 0) - (dateA ? dateA.getTime() : 0) ||
        createdTime(b) - createdTime(a)
      );
    });
    const allExams = itemsFor(courseId, "exam").sort((a, b) => {
      const daysA = daysRemaining(a.date);
      const daysB = daysRemaining(b.date);

      if (daysA === null && daysB === null) return createdTime(b) - createdTime(a);
      if (daysA === null) return 1;
      if (daysB === null) return -1;
      if (daysA >= 0 && daysB < 0) return -1;
      if (daysA < 0 && daysB >= 0) return 1;
      return daysA - daysB;
    });
    const allResources = sortByCreatedAsc(itemsFor(courseId, "resource"));
    const allFriends = sortByCreatedDesc(itemsFor(courseId, "friend"));

    const doctors = allDoctors.filter((item) => matchesSearch(item, query));
    const books = allBooks.filter((item) => matchesSearch(item, query));
    const lectures = allLectures.filter((item) => matchesSearch(item, query));
    const exams = allExams.filter((item) => matchesSearch(item, query));
    const resources = allResources.filter((item) => matchesSearch(item, query));
    const friends = allFriends.filter((item) => matchesSearch(item, query));

    const chapterEntries = allChapters
      .map((chapter) => {
        const materials = items
          .filter(
            (item) =>
              item.course === courseId &&
              item.type === "material" &&
              String(item.parent || "") === String(chapter.id)
          )
          .sort((a, b) =>
            a.title.localeCompare(b.title, undefined, {
              numeric: true,
              sensitivity: "base"
            })
          );

        const chapterMatches = matchesSearch(chapter, query);
        const visibleMaterials = chapterMatches
          ? materials
          : materials.filter((item) => matchesSearch(item, query));

        return {
          chapter,
          materials,
          visibleMaterials,
          visible: !query || chapterMatches || visibleMaterials.length > 0
        };
      })
      .filter((entry) => entry.visible);

    const searchEmpty = (sectionName: string) => (
      <EmptyState
        title={`No Matching ${sectionName} Were Found`}
        guidance="Please revise the search term or clear the search to view all records in this course."
        action={
          <button
            className="btn btn-outline btn-small"
            type="button"
            onClick={() => setSearchQuery("")}
          >
            Clear Search
          </button>
        }
      />
    );

    return (
      <>
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{course.name}</span>
        </nav>

        <section className="hero course-hero">
          <div className="hero-content">
            <div className="eyebrow">Master Class 2026 · Course Page</div>
            <h1>{course.name}</h1>
            <p>{course.description}</p>
            <div className="hero-actions">
              <button
                className="btn btn-gold"
                type="button"
                onClick={() => scrollToSection("chapters")}
              >
                View Chapters and Materials
              </button>
              <button
                className="btn btn-light"
                type="button"
                onClick={() => void refresh()}
              >
                Refresh Records
              </button>
            </div>
          </div>
        </section>

        <section className="stats-strip" aria-label={`${course.name} summary`}>
          <div className="stat-card">
            <strong>{counts.chapters}</strong>
            <span>Chapters</span>
          </div>
          <div className="stat-card">
            <strong>{counts.materials}</strong>
            <span>Materials</span>
          </div>
          <div className="stat-card">
            <strong>{allLectures.length}</strong>
            <span>Lecture updates</span>
          </div>
          <div className="stat-card">
            <strong>{counts.presentations}</strong>
            <span>Student presentations</span>
          </div>
        </section>

        <nav className="section-nav" aria-label={`${course.name} sections`}>
          <button type="button" onClick={() => scrollToSection("doctors")}>
            Doctors
          </button>
          <button type="button" onClick={() => scrollToSection("books")}>
            Books
          </button>
          <button type="button" onClick={() => scrollToSection("chapters")}>
            Chapters
          </button>
          <button type="button" onClick={() => scrollToSection("lectures")}>
            Lectures
          </button>
          <button type="button" onClick={() => scrollToSection("exams")}>
            Exams
          </button>
          <button type="button" onClick={() => scrollToSection("resources")}>
            Resources
          </button>
          <button type="button" onClick={() => scrollToSection("friends-journey")}>
            Friends’ Journey
          </button>
        </nav>

        <div className="search-panel">
          <div>
            <label htmlFor="course-search">Search This Course</label>
            <input
              id="course-search"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search chapters, materials, lectures, examinations, resources, or presentations"
            />
          </div>
          {searchQuery ? (
            <button
              className="btn btn-outline"
              type="button"
              onClick={() => setSearchQuery("")}
            >
              Clear Search
            </button>
          ) : null}
        </div>

        <section className="course-section" id="doctors">
          <SectionHeading
            kicker="Academic Staff"
            title="Doctors"
            description="The doctors responsible for this course are listed below."
            action={addButton("doctor", courseId, "Add Doctor")}
          />

          {doctors.length ? (
            <div className="people-grid">
              {doctors.map((item) => (
                <article className="person-card" key={item.id}>
                  <div className="avatar" aria-hidden="true">
                    {initials(item.title)}
                  </div>
                  <div>
                    <span className="badge badge-gold">Course Doctor</span>
                    <h3>{item.title}</h3>
                    {item.note ? <p className="note">{item.note}</p> : null}
                    {submittedBy(item)}
                  </div>
                </article>
              ))}
            </div>
          ) : query && allDoctors.length ? (
            searchEmpty("Doctors")
          ) : (
            <EmptyState
              title="No Doctors Have Been Added"
              guidance="Please add the course doctor when the information is available."
              action={addButton("doctor", courseId, "Add the First Doctor")}
            />
          )}
        </section>

        <section className="course-section" id="books">
          <SectionHeading
            kicker="Prescribed Reading"
            title="Books"
            description="Course books and recommended references are listed below."
            action={addButton("book", courseId, "Add Book")}
          />

          {books.length ? (
            <div className="book-grid">
              {books.map((item) => (
                <article className="book-card" key={item.id}>
                  <span className="badge">Book</span>
                  <h3>{item.title}</h3>
                  {item.note ? <p className="note">{item.note}</p> : null}
                  {submittedBy(item)}
                  <ResourceLink
                    item={item}
                    label="Open Book Link or File"
                    onDataUrl={openDataUrl}
                  />
                </article>
              ))}
            </div>
          ) : query && allBooks.length ? (
            searchEmpty("Books")
          ) : (
            <EmptyState
              title="No Books Have Been Added"
              guidance="Please add the prescribed book or recommended reference when it is announced."
              action={addButton("book", courseId, "Add the First Book")}
            />
          )}
        </section>

        <section className="course-section" id="chapters">
          <SectionHeading
            kicker="Course Organization"
            title="Chapters and Materials"
            description="Materials and links are organized under their respective chapters. Use Bulk Upload to publish many files under one chapter at the same time."
            action={addButton("chapter", courseId, "Add Chapter")}
          />

          {chapterEntries.length ? (
            <div className="chapter-list">
              {chapterEntries.map(({ chapter, materials, visibleMaterials }) => (
                <article className="chapter-card" key={chapter.id}>
                  <div className="chapter-header">
                    <div>
                      <span className="badge badge-gold">Chapter</span>
                      <h3>{chapter.title}</h3>
                      {chapter.note ? <p>{chapter.note}</p> : null}
                      {submittedBy(chapter)}
                      <div className="meta">
                        {materials.length}{" "}
                        {materials.length === 1 ? "material" : "materials"}
                        {query && visibleMaterials.length !== materials.length
                          ? ` · ${visibleMaterials.length} matching the search`
                          : ""}
                      </div>
                    </div>

                    <div className="chapter-actions">
                      {addButton(
                        "material",
                        courseId,
                        "Add Material",
                        chapter.id,
                        chapter.title
                      )}
                      <button
                        className="btn btn-outline btn-small"
                        type="button"
                        onClick={() => openBulk(courseId, chapter.id, chapter.title)}
                      >
                        Bulk Upload Materials
                      </button>
                    </div>
                  </div>

                  {visibleMaterials.length ? (
                    <div className="material-list">
                      {visibleMaterials.map((item) => (
                        <article className="material-row" key={item.id}>
                          <div className="material-main">
                            <span className="badge">Material</span>
                            <h4>{item.title}</h4>
                            {item.author ? (
                              <div className="meta">Uploaded by {item.author}</div>
                            ) : null}
                            {item.note ? <p className="note">{item.note}</p> : null}
                          </div>
                          <ResourceLink
                            item={item}
                            label="Open Material"
                            onDataUrl={openDataUrl}
                          />
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className="chapter-empty">
                      <p>
                        No materials have been added to this chapter. Please add the
                        first link or file, or bulk-upload the chapter’s complete set of
                        materials.
                      </p>
                      <div className="chapter-actions">
                        {addButton(
                          "material",
                          courseId,
                          "Add the First Material",
                          chapter.id,
                          chapter.title
                        )}
                        <button
                          className="btn btn-outline btn-small"
                          type="button"
                          onClick={() => openBulk(courseId, chapter.id, chapter.title)}
                        >
                          Bulk Upload Materials
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          ) : query && allChapters.length ? (
            searchEmpty("Chapters or Materials")
          ) : (
            <EmptyState
              title="No Chapters Have Been Created"
              guidance="Please create the first chapter, after which classmates may add individual materials or bulk-upload complete sets of files under it."
              action={addButton("chapter", courseId, "Add the First Chapter")}
            />
          )}
        </section>

        <section className="course-section" id="lectures">
          <SectionHeading
            kicker="Announcements"
            title="Lectures"
            description="Offline lecture files and lecture updates are published below. Online lecture links and recordings may also be added when available."
            action={addButton("lecture", courseId, "Add Lecture Update")}
          />

          {lectures.length ? (
            <div className="card-grid">
              {lectures.map((item) => {
                const hasResource = Boolean(safeUrl(item.url));
                const offline = isOfflineLecture(item);

                return (
                  <article className="info-card" key={item.id}>
                    <div className="list-item-top">
                      <span className={`badge ${hasResource ? "badge-green" : ""}`}>
                        {offline
                          ? "Offline Lecture"
                          : hasResource
                            ? "Online Lecture / Recording"
                            : "Lecture Update"}
                      </span>
                      <span className="meta">{formatDate(item.date)}</span>
                    </div>
                    <h3>{item.title}</h3>
                    {item.author ? (
                      <div className="meta">Posted by {item.author}</div>
                    ) : null}
                    {item.note ? <p className="note">{item.note}</p> : null}
                    <ResourceLink
                      item={item}
                      label={
                        offline
                          ? "Open Lecture File"
                          : "Open Lecture Link or Recording"
                      }
                      onDataUrl={openDataUrl}
                    />
                  </article>
                );
              })}
            </div>
          ) : query && allLectures.length ? (
            searchEmpty("Lecture Updates")
          ) : (
            <EmptyState
              title="No Lecture Updates Have Been Published"
              guidance="Please publish the first offline lecture file, lecture announcement, online lecture link, or recording."
              action={addButton("lecture", courseId, "Add the First Lecture Update")}
            />
          )}
        </section>

        <section className="course-section" id="exams">
          <SectionHeading
            kicker="Assessment"
            title="Exams and Past Examination Papers"
            description="Examination dates and past examination papers are listed below."
            action={addButton("exam", courseId, "Add Examination Information")}
          />

          {exams.length ? (
            <div className="card-grid">
              {exams.map((item) => {
                const days = daysRemaining(item.date);
                let status: ReactNode;

                if (days !== null && days >= 0) {
                  const label = daysLabel(days);
                  status = (
                    <span className="badge badge-gold">
                      {label.strong} · {label.span}
                    </span>
                  );
                } else if (days !== null && days < 0) {
                  status = <span className="badge">Past Examination</span>;
                } else {
                  status = <span className="badge">Date to Be Announced</span>;
                }

                return (
                  <article className="info-card" key={item.id}>
                    <div className="list-item-top">
                      {status}
                      {item.date ? (
                        <span className="meta">{formatDate(item.date)}</span>
                      ) : null}
                    </div>
                    <h3>{item.title}</h3>
                    {submittedBy(item)}
                    {item.note ? <p className="note">{item.note}</p> : null}
                    <ResourceLink
                      item={item}
                      label="Open Examination Paper or Resource"
                      onDataUrl={openDataUrl}
                    />
                  </article>
                );
              })}
            </div>
          ) : query && allExams.length ? (
            searchEmpty("Examination Records")
          ) : (
            <EmptyState
              title="No Examination Information Has Been Published"
              guidance="Please add the examination date or a past examination paper when it becomes available."
              action={addButton("exam", courseId, "Add the First Examination Record")}
            />
          )}
        </section>

        <section className="course-section" id="resources">
          <SectionHeading
            kicker="External References"
            title="Resources"
            description="Useful external resources for this course, including video playlists and reference websites, are listed below."
            action={addButton("resource", courseId, "Add Resource")}
          />

          {resources.length ? (
            <div className="card-grid">
              {resources.map((item) => (
                <article className="info-card" key={item.id}>
                  <span className="badge badge-green">External Resource</span>
                  <h3>{item.title}</h3>
                  {item.author ? (
                    <div className="meta">Submitted by {item.author}</div>
                  ) : null}
                  {item.note ? <p className="note">{item.note}</p> : null}
                  <ResourceLink
                    item={item}
                    label="Open Resource"
                    onDataUrl={openDataUrl}
                  />
                </article>
              ))}
            </div>
          ) : query && allResources.length ? (
            searchEmpty("Resources")
          ) : (
            <EmptyState
              title="No External Resources Have Been Shared"
              guidance="Please add the first useful external resource for this course, such as a video playlist or reference website."
              action={addButton("resource", courseId, "Add the First Resource")}
            />
          )}
        </section>

        <section className="course-section" id="friends-journey">
          <SectionHeading
            kicker="Student Presentations"
            title="Friends’ Journey"
            description="Past presentations by classmates are preserved below for reference and shared learning."
            action={addButton("friend", courseId, "Add Presentation")}
          />

          {friends.length ? (
            <div className="card-grid">
              {friends.map((item) => (
                <article className="info-card" key={item.id}>
                  <span className="badge badge-gold">Student Presentation</span>
                  <h3>{item.title}</h3>
                  {item.author ? (
                    <div className="meta">Presented by {item.author}</div>
                  ) : null}
                  {item.note ? <p className="note">{item.note}</p> : null}
                  <ResourceLink
                    item={item}
                    label="Open Presentation"
                    onDataUrl={openDataUrl}
                  />
                </article>
              ))}
            </div>
          ) : query && allFriends.length ? (
            searchEmpty("Student Presentations")
          ) : (
            <EmptyState
              title="No Student Presentations Have Been Shared"
              guidance="Please add the first past presentation by a classmate, including the presenter’s name and a link or file."
              action={addButton("friend", courseId, "Add the First Presentation")}
            />
          )}
        </section>
      </>
    );
  }

  function renderProgress() {
    if (!progress) return null;

    return (
      <div className="progress-wrap" aria-live="polite">
        <div className="progress-label">
          <span>{progress.text}</span>
          <span>{progress.percent}%</span>
        </div>
        <div className="progress-track" aria-hidden="true">
          <div className="progress-bar" style={{ width: `${progress.percent}%` }} />
        </div>
      </div>
    );
  }

  function renderSingleModal() {
    if (!modal || modal.kind !== "single") return null;

    const definition = FORM_DEFINITIONS[modal.type];
    const course = COURSES[modal.course];
    const maxFileSize = DEMO_MODE ? "1.5 MB" : "50 MB";

    return (
      <div
        className="modal-backdrop"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeModal();
        }}
      >
        <section
          className="modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="single-form-title"
        >
          <div className="modal-header">
            <div>
              <div className="section-kicker">
                {course.name}
                {modal.chapterTitle ? ` · ${modal.chapterTitle}` : ""}
              </div>
              <h2 id="single-form-title">{definition.title}</h2>
              <p>{definition.intro}</p>
            </div>
            <button
              className="icon-btn"
              type="button"
              onClick={closeModal}
              disabled={submitting}
              aria-label="Close form"
            >
              ×
            </button>
          </div>

          <div className="modal-body">
            <form onSubmit={handleSingleSubmit} noValidate>
              <div className="form-grid">
                <div className="field field-full">
                  <label htmlFor="field-title">
                    {definition.titleLabel}{" "}
                    <span className="required" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <input
                    id="field-title"
                    type="text"
                    maxLength={180}
                    required
                    autoFocus
                    autoComplete="off"
                    placeholder={definition.titlePlaceholder}
                    value={form.title}
                    disabled={submitting}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, title: event.target.value }))
                    }
                  />
                </div>

                <div
                  className={`field ${definition.date === "none" ? "field-full" : ""}`}
                >
                  <label htmlFor="field-author">
                    {definition.authorLabel}{" "}
                    {definition.authorRequired ? (
                      <span className="required" aria-hidden="true">
                        *
                      </span>
                    ) : null}
                  </label>
                  <input
                    id="field-author"
                    type="text"
                    maxLength={100}
                    required={definition.authorRequired}
                    autoComplete="name"
                    placeholder="Enter full name"
                    value={form.author}
                    disabled={submitting}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        author: event.target.value
                      }))
                    }
                  />
                  <p className="help-text">
                    The name will be remembered in this browser for the next upload.
                  </p>
                </div>

                {definition.date !== "none" ? (
                  <div className="field">
                    <label htmlFor="field-date">
                      {definition.dateLabel}{" "}
                      {definition.date === "required" ? (
                        <span className="required" aria-hidden="true">
                          *
                        </span>
                      ) : null}
                    </label>
                    <input
                      id="field-date"
                      type="date"
                      required={definition.date === "required"}
                      value={form.date}
                      disabled={submitting}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          date: event.target.value
                        }))
                      }
                    />
                  </div>
                ) : null}

                {definition.resource !== "none" ? (
                  <fieldset className="field field-full">
                    <legend>
                      Link or File{" "}
                      {definition.resource === "required" ? (
                        <span className="required" aria-hidden="true">
                          *
                        </span>
                      ) : null}
                    </legend>

                    <div className="resource-options" role="radiogroup" aria-label="Link or file">
                      {definition.resource === "optional" ? (
                        <label className="resource-option">
                          <input
                            type="radio"
                            name="resourceMode"
                            value="none"
                            checked={form.resourceMode === "none"}
                            disabled={submitting}
                            onChange={() =>
                              setForm((current) => ({
                                ...current,
                                resourceMode: "none"
                              }))
                            }
                          />
                          <span>No Link or File</span>
                        </label>
                      ) : null}

                      <label className="resource-option">
                        <input
                          type="radio"
                          name="resourceMode"
                          value="link"
                          checked={form.resourceMode === "link"}
                          disabled={submitting}
                          onChange={() =>
                            setForm((current) => ({
                              ...current,
                              resourceMode: "link"
                            }))
                          }
                        />
                        <span>Add a Link</span>
                      </label>

                      <label className="resource-option">
                        <input
                          type="radio"
                          name="resourceMode"
                          value="file"
                          checked={form.resourceMode === "file"}
                          disabled={submitting}
                          onChange={() =>
                            setForm((current) => ({
                              ...current,
                              resourceMode: "file"
                            }))
                          }
                        />
                        <span>Upload a File</span>
                      </label>
                    </div>

                    {form.resourceMode === "link" ? (
                      <div>
                        <label className="sr-only" htmlFor="field-url">
                          Link
                        </label>
                        <input
                          id="field-url"
                          type="url"
                          maxLength={2048}
                          inputMode="url"
                          autoComplete="off"
                          placeholder="https://example.com/resource"
                          value={form.url}
                          disabled={submitting}
                          onChange={(event) =>
                            setForm((current) => ({
                              ...current,
                              url: event.target.value
                            }))
                          }
                        />
                        <p className="help-text">
                          Links open in a new tab. Only http:// and https:// links are
                          accepted.
                        </p>
                      </div>
                    ) : null}

                    {form.resourceMode === "file" ? (
                      <div className="file-box">
                        <label className="sr-only" htmlFor="field-file">
                          Choose a file
                        </label>
                        <input
                          id="field-file"
                          type="file"
                          accept=".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.gif,.webp,.zip,.txt"
                          disabled={submitting}
                          onChange={(event) => {
                            const file = event.target.files?.[0] || null;
                            setSingleFile(file);
                            setFormError("");

                            if (file) {
                              try {
                                validateFile(file);
                              } catch (error) {
                                setFormError(
                                  error instanceof Error
                                    ? error.message
                                    : "The selected file is not valid."
                                );
                              }
                            }
                          }}
                        />
                        <div className="selected-file">
                          {singleFile
                            ? `Selected file: ${singleFile.name} (${formatFileSize(
                                singleFile.size
                              )})`
                            : `Accepted files: PDF, PowerPoint, Word, Excel, images, ZIP, and text. Maximum size: ${maxFileSize}.`}
                        </div>
                      </div>
                    ) : null}
                  </fieldset>
                ) : null}

                <div className="field field-full">
                  <label htmlFor="field-note">
                    {definition.noteLabel}{" "}
                    {definition.noteRequired ? (
                      <span className="required" aria-hidden="true">
                        *
                      </span>
                    ) : null}
                  </label>
                  <textarea
                    id="field-note"
                    maxLength={1200}
                    required={definition.noteRequired}
                    placeholder={definition.notePlaceholder}
                    value={form.note}
                    disabled={submitting}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, note: event.target.value }))
                    }
                  />
                </div>
              </div>

              {renderProgress()}
              {formError ? (
                <div className="form-error" role="alert">
                  {formError}
                </div>
              ) : null}

              <p className="form-note">
                Submissions are public and appear immediately after saving. There is no
                public deletion facility; removal is performed by the administrator
                through the database dashboard.
                {DEMO_MODE
                  ? " In demonstration mode, this submission will remain in this browser only."
                  : ""}
              </p>

              <div className="modal-actions">
                <button
                  className="btn btn-outline"
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button className="btn btn-primary" type="submit" disabled={submitting}>
                  {submitting ? "Publishing…" : definition.submitLabel}
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>
    );
  }

  function renderBulkModal() {
    if (!modal || modal.kind !== "bulk") return null;

    const course = COURSES[modal.course];
    const totalSize = bulkFiles.reduce((sum, file) => sum + file.size, 0);
    const maxFileSize = DEMO_MODE ? "1.5 MB" : "50 MB";

    return (
      <div
        className="modal-backdrop"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeModal();
        }}
      >
        <section
          className="modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bulk-form-title"
        >
          <div className="modal-header">
            <div>
              <div className="section-kicker">
                {course.name} · {modal.chapterTitle}
              </div>
              <h2 id="bulk-form-title">Bulk Upload Materials</h2>
              <p>
                Please select all material files for this chapter. Each file will be
                published as a separate material, using its file name as the title.
              </p>
            </div>
            <button
              className="icon-btn"
              type="button"
              onClick={closeModal}
              disabled={submitting}
              aria-label="Close bulk upload form"
            >
              ×
            </button>
          </div>

          <div className="modal-body">
            <form onSubmit={handleBulkSubmit} noValidate>
              <div className="form-grid">
                <div className="field field-full">
                  <label htmlFor="bulk-author">
                    Uploader’s name{" "}
                    <span className="required" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <input
                    id="bulk-author"
                    type="text"
                    maxLength={100}
                    required
                    autoFocus
                    autoComplete="name"
                    placeholder="Enter full name"
                    value={bulkAuthor}
                    disabled={submitting}
                    onChange={(event) => setBulkAuthor(event.target.value)}
                  />
                  <p className="help-text">
                    The name will be remembered in this browser for the next upload.
                  </p>
                </div>

                <div className="field field-full">
                  <label htmlFor="bulk-files">
                    Material files{" "}
                    <span className="required" aria-hidden="true">
                      *
                    </span>
                  </label>

                  <div
                    className={`file-box ${dragging ? "dragging" : ""}`}
                    onDragOver={(event) => {
                      event.preventDefault();
                      if (!submitting) setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={handleBulkDrop}
                  >
                    <input
                      ref={bulkInputRef}
                      id="bulk-files"
                      type="file"
                      multiple
                      accept=".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.gif,.webp,.zip,.txt"
                      disabled={submitting}
                      onChange={(event) => {
                        addBulkFiles(Array.from(event.target.files || []));
                        event.target.value = "";
                      }}
                    />
                    <div className="selected-file">
                      Select multiple files, or drag and drop them here. Accepted files:
                      PDF, PowerPoint, Word, Excel, images, ZIP, and text. Maximum{" "}
                      {maxFileSize} per file and {MAX_BULK_FILES} files per batch.
                    </div>

                    {bulkFiles.length ? (
                      <>
                        <div className="selected-file">
                          <strong>
                            {bulkFiles.length} file(s) selected ·{" "}
                            {formatFileSize(totalSize)} in total
                          </strong>
                        </div>

                        <div className="selected-files">
                          {bulkFiles.map((file, index) => (
                            <div
                              className="selected-file-row"
                              key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
                            >
                              <span>
                                {file.name}
                                <small>
                                  Title: {titleFromFileName(file.name)} ·{" "}
                                  {formatFileSize(file.size)}
                                </small>
                              </span>
                              <button
                                className="btn btn-outline btn-small"
                                type="button"
                                disabled={submitting}
                                onClick={() =>
                                  setBulkFiles((current) =>
                                    current.filter(
                                      (_, currentIndex) => currentIndex !== index
                                    )
                                  )
                                }
                              >
                                Remove
                              </button>
                            </div>
                          ))}
                        </div>
                      </>
                    ) : null}
                  </div>
                </div>

                <div className="field field-full">
                  <label htmlFor="bulk-note">Common note for all files</label>
                  <textarea
                    id="bulk-note"
                    maxLength={1200}
                    placeholder="Optional guidance that applies to every file in this batch"
                    value={bulkNote}
                    disabled={submitting}
                    onChange={(event) => setBulkNote(event.target.value)}
                  />
                </div>
              </div>

              {renderProgress()}

              {bulkResults.length ? (
                <div className="upload-results" aria-live="polite">
                  {bulkResults.map((result, index) => (
                    <div
                      className={`upload-result-row ${result.status}`}
                      key={`${result.name}-${index}`}
                    >
                      <span>
                        <strong>
                          {result.status === "success" ? "Published" : "Not published"}:
                        </strong>{" "}
                        {result.name}
                        <small>{result.message}</small>
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}

              {formError ? (
                <div className="form-error" role="alert">
                  {formError}
                </div>
              ) : null}

              <p className="form-note">
                Files are uploaded one at a time so that progress and any failure can be
                reported clearly. Successful files are published immediately. There is no
                public deletion facility; removal is performed by the administrator
                through the database dashboard.
                {DEMO_MODE
                  ? " In demonstration mode, bulk uploads remain in this browser only and are limited by browser storage."
                  : ""}
              </p>

              <div className="modal-actions">
                <button
                  className="btn btn-outline"
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button className="btn btn-primary" type="submit" disabled={submitting}>
                  {submitting
                    ? "Uploading Materials…"
                    : `Publish ${bulkFiles.length || ""} Material File${
                        bulkFiles.length === 1 ? "" : "s"
                      }`}
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>
    );
  }

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      {renderHeader()}

      {DEMO_MODE ? (
        <div className="demo-notice" role="note">
          <div className="demo-notice-inner">
            <strong>Demonstration Mode</strong>
            <span>
              {PARTIAL_CONFIG
                ? "The Supabase configuration is incomplete, so demonstration mode is active. Demo data stays in this browser only and is not shared with other visitors."
                : "Demonstration mode is active because Supabase has not been configured. Demo data stays in this browser only and is not shared with other visitors."}
            </span>
          </div>
        </div>
      ) : null}

      <main id="main-content" tabIndex={-1}>
        {loading ? (
          <section className="loading-panel" aria-label="Loading">
            <div className="spinner" aria-hidden="true" />
            <h2>Loading the Class Website</h2>
            <p className="meta">
              Please wait while the latest course records are retrieved.
            </p>
          </section>
        ) : loadError ? (
          <section className="error-panel" role="alert">
            <div className="section-kicker">Connection Notice</div>
            <h2>The Class Records Could Not Be Loaded</h2>
            <p>{loadError}</p>
            <p className="meta">
              Please confirm that the Supabase table, storage bucket, public policies,
              and Vercel environment variables have been configured correctly.
            </p>
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => void refresh()}
            >
              Try Again
            </button>
          </section>
        ) : initialCourse ? (
          renderCourse(initialCourse)
        ) : (
          renderHome()
        )}
      </main>

      {renderFooter()}
      {renderSingleModal()}
      {renderBulkModal()}

      <div
        className={`toast ${toast ? "visible" : ""}`}
        role="status"
        aria-live="polite"
      >
        {toast ? (
          <>
            <strong>{toast.title}</strong>
            <span>{toast.message}</span>
          </>
        ) : null}
      </div>
    </>
  );
}
