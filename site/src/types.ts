export interface SubjectMeta {
  sNo: number;
  code: string;
  name: string;
  shortName: string;
  type: 'COMPULSORY' | 'ELECTIVE';
  credits: number;
  folder: string | null;
  accent: string;
  status: string;
  solutionsStatus: string;
  verifiedPaperCount: number;
  verifiedSolutionCount: number;
  totalPages: number;
  notes: string;
  legacyCodesChecked: string[];
}

export interface BundlePaperBookmark {
  relativePath: string;
  label: string;
  startPage: number;
  pageCount: number;
  year: string;
  monthInfo: string;
  examType: string;
  sourceCode: string;
}

export interface CombinedBundle {
  bundleId: string;
  subjectCode: string;
  subjectFolder: string;
  sourceCode: string;
  isRelated: boolean;
  outputRelativePath: string;
  sizeBytes: number;
  totalPages: number;
  bookmarkCount: number;
  verifiedSelectablePages: number;
  yearRange: string;
  papers: BundlePaperBookmark[];
}

export interface IndividualFile {
  relativePath: string;
  subjectCode: string;
  subjectFolder: string;
  category: string;
  sourceCode: string;
  matchType: string;
  year: string;
  monthInfo: string;
  examType: string;
  sizeBytes: number;
  pageCount: number;
  siteUrl: string;
  driveViewUrl: string;
  bundleId: string | null;
  startPageInBundle: number | null;
}

export interface OcrPageEntry {
  id: string;
  subjectCode: string;
  sourceCode: string;
  bundleId: string | null;
  pdfRelativePath: string;
  paperLabel: string;
  pageInPdf: number;
  pageInPaper: number;
  isSolution: boolean;
  text: string;
}

export interface ExcludedSourceFile {
  sourceCode: string;
  year: string;
  monthInfo: string;
  examType: string;
  reason: string;
  siteUrl: string;
}

export interface AuditedSource {
  name: string;
  url: string;
  status: string;
  details: string;
}

export interface ArchiveCatalog {
  generatedAtUtc: string;
  totals: {
    registeredSubjects: number;
    subjectsWithPapers: number;
    subjectsWithDedicatedSolutions: number;
    verifiedPapers: number;
    verifiedSolutions: number;
    totalVerifiedPdfs: number;
    combinedBundles: number;
    totalOcrPages: number;
    excludedMislabeled: number;
  };
  subjects: SubjectMeta[];
  bundles: CombinedBundle[];
  files: IndividualFile[];
  excludedMislabeled: ExcludedSourceFile[];
  auditedSources: AuditedSource[];
}

export interface SearchHit {
  entry: OcrPageEntry;
  snippet: string;
  matchCount: number;
}

export interface ReaderTarget {
  title: string;
  subtitle: string;
  subjectCode: string;
  sourceCode: string;
  pdfUrl: string;
  downloadName: string;
  initialPage: number;
  totalPages: number;
  bookmarks: Array<{ label: string; page: number; pageCount: number }>;
  ocrPages: Array<{ pageNumber: number; label: string; text: string }>;
}
