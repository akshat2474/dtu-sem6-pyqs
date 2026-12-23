import type { OcrPageEntry, SearchHit, TopicQuestion, TopicsIndex } from '../types';

export interface TopicSearchHit {
  question: TopicQuestion;
  topicLabel: string;
  unit: string;
  snippet: string;
  matchCount: number;
}

export interface HighlightChunk {
  text: string;
  match: boolean;
}

function tokenizeQuery(rawQuery: string): string[] {
  const cleaned = rawQuery.trim().toLowerCase();
  if (cleaned.length < 2) return [];
  return cleaned.split(/\s+/).filter((t) => t.length >= 2);
}

function extractSnippet(text: string, terms: string[]): string {
  const lower = text.toLowerCase();
  let firstIdx = -1;
  for (const term of terms) {
    const idx = lower.indexOf(term);
    if (idx !== -1 && (firstIdx === -1 || idx < firstIdx)) {
      firstIdx = idx;
    }
  }
  if (firstIdx === -1) return text.slice(0, 220).replace(/\s+/g, ' ').trim();
  const start = Math.max(0, firstIdx - 70);
  const end = Math.min(text.length, firstIdx + 200);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < text.length ? '…' : '';
  return `${prefix}${text.slice(start, end).replace(/\s+/g, ' ').trim()}${suffix}`;
}

function scoreEntry(text: string, terms: string[]): number {
  const lower = text.toLowerCase();
  let total = 0;
  for (const term of terms) {
    if (!lower.includes(term)) return 0;
    let pos = 0;
    while ((pos = lower.indexOf(term, pos)) !== -1) {
      total += 1;
      pos += term.length;
    }
  }
  return total;
}

export function searchOcrPages(
  entries: OcrPageEntry[],
  rawQuery: string,
  subjectFilter: string,
  limit = 24
): SearchHit[] {
  const terms = tokenizeQuery(rawQuery);
  if (terms.length === 0) return [];

  const hits: SearchHit[] = [];
  for (const entry of entries) {
    if (subjectFilter !== 'ALL' && entry.subjectCode !== subjectFilter) continue;
    const haystack = `${entry.sourceCode} ${entry.paperLabel} ${entry.text}`;
    const count = scoreEntry(haystack, terms);
    if (count > 0) {
      hits.push({
        entry,
        snippet: extractSnippet(entry.text, terms),
        matchCount: count,
      });
    }
  }

  hits.sort((a, b) => b.matchCount - a.matchCount);
  return hits.slice(0, limit);
}

export function searchTopicQuestions(
  topicsIndex: TopicsIndex | null,
  rawQuery: string,
  limit = 16
): TopicSearchHit[] {
  if (!topicsIndex) return [];
  const terms = tokenizeQuery(rawQuery);
  if (terms.length === 0) return [];

  const hits: TopicSearchHit[] = [];
  for (const subj of Object.values(topicsIndex.subjects)) {
    for (const topic of subj.topics) {
      for (const q of topic.questions) {
        const haystack = `${subj.subjectCode} ${topic.label} ${q.sourceCode} ${q.paperLabel} ${q.text}`;
        const count = scoreEntry(haystack, terms);
        if (count > 0) {
          hits.push({
            question: q,
            topicLabel: topic.label,
            unit: topic.unit,
            snippet: extractSnippet(q.text, terms),
            matchCount: count,
          });
        }
      }
    }
  }

  hits.sort((a, b) => b.matchCount - a.matchCount);
  return hits.slice(0, limit);
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function splitHighlightedParts(text: string, rawQuery: string): HighlightChunk[] {
  const terms = tokenizeQuery(rawQuery);
  if (terms.length === 0) return [{ text, match: false }];

  const pattern = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi');
  const parts = text.split(pattern);
  const lowerTerms = new Set(terms);
  return parts
    .filter((p) => p.length > 0)
    .map((part) => ({ text: part, match: lowerTerms.has(part.toLowerCase()) }));
}
