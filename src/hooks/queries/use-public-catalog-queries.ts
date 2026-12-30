"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/query-keys";
import {
  getAdmissionCycles,
  getDocumentTypes,
  getPublicBranches,
  getPublicApplicationTypes,
  getPublicFaculties,
  getFacultyPrograms,
} from "@/services/public-catalog.service";

const CATALOG_STALE_TIME = 12 * 60 * 60 * 1000; // 12 hours
const CATALOG_GC_TIME = 24 * 60 * 60 * 1000;    // 24 hours

/** Public catalog calls: fail fast (10 s timeout on the client) and retry once after a short pause. */
const PUBLIC_CATALOG_RETRY = { retry: 1, retryDelay: 500 } as const;

export function usePublicFacultiesQuery() {
  return useQuery({
    queryKey: queryKeys.publicCatalog.faculties,
    queryFn: async () => {
      const res = await getPublicFaculties();
      return Array.isArray(res) ? res : [];
    },
    staleTime: CATALOG_STALE_TIME,
    gcTime: CATALOG_GC_TIME,
    ...PUBLIC_CATALOG_RETRY,
  });
}

/**
 * Programs of one faculty (a single page). With `keepPreviousData` the previous faculty's list stays in `data`
 * while the next one loads; callers must then treat `isPlaceholderData` as "still loading".
 */
export function useFacultyProgramsQuery(
  facultyId?: string | number,
  options?: { keepPreviousData?: boolean },
) {
  return useQuery({
    queryKey: queryKeys.publicCatalog.facultyPrograms(facultyId),
    queryFn: () => facultyId ? getFacultyPrograms(facultyId) : Promise.resolve([]),
    enabled: Boolean(facultyId),
    staleTime: CATALOG_STALE_TIME,
    gcTime: CATALOG_GC_TIME,
    placeholderData: options?.keepPreviousData ? keepPreviousData : undefined,
    ...PUBLIC_CATALOG_RETRY,
  });
}

/** Active programs across every faculty (the public catalog is only exposed per faculty). */
export function useAllPublicProgramsQuery(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.publicCatalog.allPrograms,
    queryFn: async () => {
      const faculties = await getPublicFaculties();
      const lists = await Promise.all(
        (Array.isArray(faculties) ? faculties : []).map((faculty) => getFacultyPrograms(faculty.id))
      );
      return lists.flat();
    },
    enabled: options?.enabled ?? true,
    staleTime: CATALOG_STALE_TIME,
    gcTime: CATALOG_GC_TIME,
  });
}

export function useDocumentTypesQuery() {
  return useQuery({
    queryKey: queryKeys.publicCatalog.documentTypes,
    queryFn: async () => {
      const res = await getDocumentTypes();
      return Array.isArray(res) ? res : [];
    },
  });
}

export function usePublicBranchesQuery(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.publicCatalog.branches,
    queryFn: getPublicBranches,
    enabled: options?.enabled ?? true,
    staleTime: CATALOG_STALE_TIME,
    gcTime: CATALOG_GC_TIME,
    ...PUBLIC_CATALOG_RETRY,
  });
}

export function usePublicApplicationTypesQuery({ gcTime = CATALOG_GC_TIME }: { gcTime?: number } = {}) {
  return useQuery({
    queryKey: queryKeys.publicCatalog.applicationTypes,
    queryFn: getPublicApplicationTypes,
    staleTime: CATALOG_STALE_TIME,
    gcTime,
  });
}

export function usePublicAdmissionCyclesQuery() {
  return useQuery({
    queryKey: queryKeys.publicCatalog.admissionCycles,
    queryFn: async () => {
      const res = await getAdmissionCycles();
      return Array.isArray(res) ? res : [];
    },
    staleTime: CATALOG_STALE_TIME,
    gcTime: CATALOG_GC_TIME,
  });
}
