import type { KhatmaStatus, JuzRecord } from '../types';
import { summarizeJuzRecords } from './khatma';

interface ClaimInput {
  juzNumber: number;
  participantUid: string;
  participantName: string;
  now: string;
}

interface ParticipantMutationInput {
  juzNumber: number;
  participantUid: string;
}

interface CompletionInput extends ParticipantMutationInput {
  now: string;
}

interface JuzMutationResult {
  nextJuz: JuzRecord[];
  updatedRecord: JuzRecord;
}

export interface CloudMutationSummary {
  claimedCount: number;
  completedCount: number;
  status: KhatmaStatus;
}

// Cap on how many juz a single participant may actively hold (claimed but not
// completed) in one khatma. Prevents a single (often anonymous) user from
// claiming the whole board and stalling it, and nudges people to finish.
export const MAX_ACTIVE_CLAIMS_PER_USER = 5;

function getRecord(juz: JuzRecord[], juzNumber: number) {
  const record = juz.find((item) => item.juzNumber === juzNumber);
  if (!record) {
    throw new Error('This juz could not be found.');
  }
  return record;
}

function replaceRecord(juz: JuzRecord[], updatedRecord: JuzRecord) {
  return juz.map((item) => (item.juzNumber === updatedRecord.juzNumber ? updatedRecord : item));
}

export function applyClaimToJuz(
  juz: JuzRecord[],
  input: ClaimInput,
  maxActiveClaims: number = MAX_ACTIVE_CLAIMS_PER_USER,
): JuzMutationResult {
  const record = getRecord(juz, input.juzNumber);
  if (record.state !== 'available') {
    throw new Error('This juz has already been claimed.');
  }

  const activeClaims = juz.filter(
    (item) => item.state === 'claimed' && item.participantUid === input.participantUid,
  ).length;
  if (activeClaims >= maxActiveClaims) {
    throw new Error(
      `You can hold up to ${maxActiveClaims} juz at once. Please complete or release one before claiming another.`,
    );
  }

  const updatedRecord: JuzRecord = {
    ...record,
    state: 'claimed',
    participantUid: input.participantUid,
    participantName: input.participantName,
    claimedAt: input.now,
    completedAt: null,
  };

  return {
    updatedRecord,
    nextJuz: replaceRecord(juz, updatedRecord),
  };
}

export function applyCompletionToJuz(juz: JuzRecord[], input: CompletionInput): JuzMutationResult {
  const record = getRecord(juz, input.juzNumber);
  if (record.participantUid !== input.participantUid) {
    throw new Error('Only the person who claimed this juz can complete it.');
  }

  const updatedRecord: JuzRecord = {
    ...record,
    state: 'completed',
    completedAt: input.now,
  };

  return {
    updatedRecord,
    nextJuz: replaceRecord(juz, updatedRecord),
  };
}

export function applyReleaseToJuz(juz: JuzRecord[], input: ParticipantMutationInput): JuzMutationResult {
  const record = getRecord(juz, input.juzNumber);
  if (record.participantUid !== input.participantUid) {
    throw new Error('Only the person who claimed this juz can release it.');
  }

  const updatedRecord: JuzRecord = {
    ...record,
    state: 'available',
    participantUid: null,
    participantName: null,
    claimedAt: null,
    completedAt: null,
  };

  return {
    updatedRecord,
    nextJuz: replaceRecord(juz, updatedRecord),
  };
}

export function applyUndoCompleteToJuz(juz: JuzRecord[], input: ParticipantMutationInput): JuzMutationResult {
  const record = getRecord(juz, input.juzNumber);
  if (record.participantUid !== input.participantUid) {
    throw new Error('Only the person who completed this juz can undo it.');
  }
  if (record.state !== 'completed') {
    throw new Error('Only completed juz can be undone.');
  }

  const updatedRecord: JuzRecord = {
    ...record,
    state: 'claimed',
    completedAt: null,
  };

  return {
    updatedRecord,
    nextJuz: replaceRecord(juz, updatedRecord),
  };
}

export function summarizeCloudMutation(juz: JuzRecord[]): CloudMutationSummary {
  const summary = summarizeJuzRecords(juz);

  return {
    claimedCount: summary.claimedCount,
    completedCount: summary.completedCount,
    status: summary.completedCount === 30 ? 'completed' : 'active',
  };
}
