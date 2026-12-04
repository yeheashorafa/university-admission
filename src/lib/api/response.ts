export function extractArray<T>(responseData: unknown): T[] {
  if (!responseData) return [];
  if (Array.isArray(responseData)) return responseData as T[];

  if (responseData && typeof responseData === "object") {
    const obj = responseData as Record<string, unknown>;

    if (Array.isArray(obj.data)) return obj.data as T[];
    if (Array.isArray(obj.items)) return obj.items as T[];
    if (Array.isArray(obj.results)) return obj.results as T[];
    if (Array.isArray(obj.users)) return obj.users as T[];

    if (obj.users && typeof obj.users === "object" && obj.users !== null) {
      const usersInner = obj.users as Record<string, unknown>;
      if (Array.isArray(usersInner.data)) return usersInner.data as T[];
    }

    if (obj.data && typeof obj.data === "object" && obj.data !== null) {
      const inner = obj.data as Record<string, unknown>;

      if (Array.isArray(inner.data)) return inner.data as T[];
      if (Array.isArray(inner.items)) return inner.items as T[];
      if (Array.isArray(inner.results)) return inner.results as T[];
      if (Array.isArray(inner.users)) return inner.users as T[];

      if (inner.users && typeof inner.users === "object" && inner.users !== null) {
        const usersInner = inner.users as Record<string, unknown>;
        if (Array.isArray(usersInner.data)) return usersInner.data as T[];
      }

      if (inner.data && typeof inner.data === "object" && inner.data !== null) {
        const inner2 = inner.data as Record<string, unknown>;
        if (Array.isArray(inner2.data)) return inner2.data as T[];
        if (Array.isArray(inner2.items)) return inner2.items as T[];
        if (Array.isArray(inner2.results)) return inner2.results as T[];
      }
    }
  }

  return [];
}

export function extractLastPage(responseData: unknown): number {
  if (!responseData || typeof responseData !== "object") return 1;

  const obj = responseData as Record<string, unknown>;
  const data = obj.data;
  const dataObj = data && typeof data === "object" ? (data as Record<string, unknown>) : null;
  const dataMeta = dataObj?.meta;
  const dataMetaObj = dataMeta && typeof dataMeta === "object" ? (dataMeta as Record<string, unknown>) : null;
  const meta = obj.meta;
  const metaObj = meta && typeof meta === "object" ? (meta as Record<string, unknown>) : null;

  const candidates = [
    dataMetaObj?.last_page,
    metaObj?.last_page,
    dataObj?.last_page,
    obj.last_page,
  ];

  for (const candidate of candidates) {
    const value = Number(candidate);
    if (Number.isFinite(value) && value > 0) {
      return Math.floor(value);
    }
  }

  return 1;
}

export function extractApplicationsArray<T>(responseData: unknown): T[] {
  if (!responseData) return [];
  if (Array.isArray(responseData)) return responseData as T[];

  if (responseData && typeof responseData === "object") {
    const obj = responseData as Record<string, unknown>;

    // Priority 1: Direct applications array
    if (Array.isArray(obj.applications)) return obj.applications as T[];

    // Priority 2: applications.data
    if (obj.applications && typeof obj.applications === "object" && obj.applications !== null) {
      const apps = obj.applications as Record<string, unknown>;
      if (Array.isArray(apps.data)) return apps.data as T[];
    }

    if (obj.data && typeof obj.data === "object" && obj.data !== null) {
      const inner = obj.data as Record<string, unknown>;

      // Priority 3: data.applications array
      if (Array.isArray(inner.applications)) return inner.applications as T[];

      // Priority 4: data.applications.data
      if (inner.applications && typeof inner.applications === "object" && inner.applications !== null) {
        const apps = inner.applications as Record<string, unknown>;
        if (Array.isArray(apps.data)) return apps.data as T[];
      }

      // Priority 5: data.data (standard Laravel pagination)
      if (Array.isArray(inner.data)) return inner.data as T[];
    }
  }

  // Fallback to standard extraction
  return extractArray<T>(responseData);
}

export function extractResource<T>(responseData: unknown): T {
  if (responseData && typeof responseData === "object") {
    const obj = responseData as Record<string, unknown>;
    if ("data" in obj && obj.data !== undefined && obj.data !== null) {
      return obj.data as T;
    }
  }
  return responseData as T;
}
