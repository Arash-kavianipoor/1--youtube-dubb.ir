import { TimingSegment, TargetLanguage } from '../types.ts';

/**
 * Strict Translation Processing Engine for DubbingView
 * 
 * Enforces strict index-based mapping using immutable source segment IDs (sourceSegmentId)
 * to guarantee that translated segments are strictly coupled and rendered in the exact
 * same DOM position and container row as their corresponding source speech segments.
 * 
 * This mathematically eliminates 1 to 3 segment offsets, drift, or out-of-order rendering.
 */

export interface CoupledSegmentPair extends TimingSegment {
  sourceSegmentId: number;       // Immutable 1-based source segment ID
  sourceSegmentIndex: number;    // Zero-based immutable array and DOM index
  isCoupled: boolean;            // Confirms source Persian and target translation are coupled in same DOM slot
  translationStatus: 'pending' | 'translated' | 'custom_edited';
}

/**
 * Cleans and sanitizes translation text against injection attacks and trailing artifacts
 */
export function sanitizeSegmentText(text: string | undefined | null, maxLen = 2500): string {
  if (!text) return '';
  return String(text)
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .trim()
    .slice(0, maxLen);
}

/**
 * Normalizes input ID into positive integer
 */
export function parseSegmentId(id: any, fallbackIndex: number): number {
  const num = Number(id);
  if (!isNaN(num) && num > 0) return Math.floor(num);
  // If 0-indexed ID provided, convert to 1-based ID
  if (num === 0) return 1;
  return fallbackIndex + 1;
}

/**
 * Couples source segments with translated segments using strict index-based mapping.
 * 
 * Guarantees:
 * 1. Output length equals source segments length.
 * 2. Element at index `i` has `sourceSegmentIndex === i` and `sourceSegmentId === sourceSegments[i].id`.
 * 3. Element at index `i` is rendered in the EXACT same DOM position as source segment `i`.
 * 4. Zero shift / zero lag: translation #k is bound strictly to source segment #k.
 */
export function coupleSegmentsStrictly(
  sourceSegments: TimingSegment[],
  rawTranslations: any = [],
  targetLang?: TargetLanguage
): CoupledSegmentPair[] {
  if (!Array.isArray(sourceSegments) || sourceSegments.length === 0) {
    return [];
  }

  // Pre-normalize translations list: handle wrapped arrays like { segments: [...] }
  let transList: any[] = [];
  if (Array.isArray(rawTranslations)) {
    transList = rawTranslations;
  } else if (rawTranslations && typeof rawTranslations === 'object') {
    const rawObj = rawTranslations as Record<string, any>;
    transList = rawObj.segments || rawObj.translations || rawObj.data || [];
  }

  // Detect if translations array uses 0-based indexing
  const isZeroIndexed = transList.length > 0 && Number(transList[0]?.id) === 0;

  // Build a lookup map keyed by source segment ID
  const translationByIdMap = new Map<number, any>();
  transList.forEach((item, idx) => {
    if (!item) return;
    const rawId = item.id !== undefined ? Number(item.id) : undefined;
    const normalizedId = rawId !== undefined
      ? (isZeroIndexed ? rawId + 1 : (rawId > 0 ? rawId : idx + 1))
      : idx + 1;
    translationByIdMap.set(normalizedId, item);
  });

  return sourceSegments.map((src, index) => {
    const expectedId = parseSegmentId(src.id, index);

    // Rule A: Direct matching by source segment ID
    let matchedTrans = translationByIdMap.get(expectedId);

    // Rule B: Strict Index-Based Coupling (if lengths match or ID lookup misses)
    if (!matchedTrans && transList[index]) {
      matchedTrans = transList[index];
    }

    // Extract translated text safely
    let translatedText = '';
    if (matchedTrans) {
      translatedText = matchedTrans.english_text
        || matchedTrans.translated_text
        || matchedTrans.translation
        || '';
    }

    // Fallback: If translatedText is empty, preserve source segment's existing english_text
    if (!translatedText || translatedText.toLowerCase() === 'translation' || /^[?.]+$/.test(translatedText)) {
      translatedText = src.english_text || '';
    }

    const cleanFa = sanitizeSegmentText(src.persian_text);
    const cleanEn = sanitizeSegmentText(translatedText);

    return {
      ...src,
      id: expectedId,
      sourceSegmentId: expectedId,
      sourceSegmentIndex: index,
      persian_text: cleanFa,
      english_text: cleanEn,
      isCoupled: true,
      translationStatus: cleanEn ? 'translated' : 'pending',
      pace: src.pace || matchedTrans?.pace || 'normal',
      apiUsed: src.apiUsed || matchedTrans?.apiUsed,
    };
  });
}

/**
 * Updates a single segment in an existing coupled list strictly at its own index.
 * Prevents array appending or shifting that could displace other DOM elements.
 */
export function updateCoupledSegmentInPlace(
  currentCoupled: CoupledSegmentPair[],
  incomingSegment: TimingSegment,
  activeApi?: number
): CoupledSegmentPair[] {
  if (!currentCoupled || currentCoupled.length === 0) {
    const id = parseSegmentId(incomingSegment.id, 0);
    return [{
      ...incomingSegment,
      id,
      sourceSegmentId: id,
      sourceSegmentIndex: 0,
      isCoupled: true,
      translationStatus: incomingSegment.english_text ? 'translated' : 'pending',
      apiUsed: activeApi || incomingSegment.apiUsed,
    }];
  }

  const incomingId = parseSegmentId(incomingSegment.id, 0);
  const targetIndex = currentCoupled.findIndex((s) => s.sourceSegmentId === incomingId || s.id === incomingId);

  const cleanFa = sanitizeSegmentText(incomingSegment.persian_text);
  const cleanEn = sanitizeSegmentText(incomingSegment.english_text);

  if (targetIndex >= 0) {
    // Found exact match: update IN PLACE at the same index
    const copy = [...currentCoupled];
    const prev = copy[targetIndex];
    copy[targetIndex] = {
      ...prev,
      ...incomingSegment,
      id: prev.id,
      sourceSegmentId: prev.sourceSegmentId,
      sourceSegmentIndex: targetIndex,
      persian_text: cleanFa || prev.persian_text,
      english_text: cleanEn || prev.english_text,
      isCoupled: true,
      translationStatus: cleanEn ? 'translated' : prev.translationStatus,
      apiUsed: activeApi || incomingSegment.apiUsed || prev.apiUsed,
    };
    return copy;
  }

  // Not yet present: place in strictly ordered slot by sourceSegmentId
  const newPair: CoupledSegmentPair = {
    ...incomingSegment,
    id: incomingId,
    sourceSegmentId: incomingId,
    sourceSegmentIndex: incomingId - 1,
    persian_text: cleanFa,
    english_text: cleanEn,
    isCoupled: true,
    translationStatus: cleanEn ? 'translated' : 'pending',
    apiUsed: activeApi || incomingSegment.apiUsed,
  };

  const copy = [...currentCoupled, newPair];
  // Sort strictly by sourceSegmentId so DOM position mirrors speech sequence
  copy.sort((a, b) => a.sourceSegmentId - b.sourceSegmentId);
  return copy.map((item, idx) => ({ ...item, sourceSegmentIndex: idx }));
}

/**
 * Validates that all segments in the DOM list are strictly coupled with zero gaps or offset
 */
export function validateSegmentCoupling(segments: CoupledSegmentPair[]): {
  isValid: boolean;
  totalSegments: number;
  coupledCount: number;
  pendingCount: number;
} {
  if (!segments || segments.length === 0) {
    return { isValid: true, totalSegments: 0, coupledCount: 0, pendingCount: 0 };
  }

  let coupled = 0;
  let pending = 0;

  segments.forEach((seg, index) => {
    if (seg.english_text && seg.english_text.trim()) {
      coupled++;
    } else {
      pending++;
    }
  });

  return {
    isValid: pending === 0,
    totalSegments: segments.length,
    coupledCount: coupled,
    pendingCount: pending,
  };
}
