// Snapshots come back from JSONB with different object key ordering.
// Preserve array order (including exercises and sets).
export function canonical(value) {
  return JSON.stringify(value, (_, item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return item;
    return Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]]));
  });
}

function union(primary = [], secondary = [], keyFor = item => item.id || canonical(item)) {
  const seen = new Set();
  return [...primary, ...secondary].filter(item => {
    const key = keyFor(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function activeCopies(local, cloud, sessions) {
  const done = new Set(sessions.map(s => s.id).filter(Boolean));
  return [local.active, cloud.active].map(a => a && !done.has(a.id) ? a : null);
}

export function activeConflict(local, cloud) {
  const [a, b] = activeCopies(local, cloud, [...local.sessions, ...cloud.sessions]);
  return !!(a && b && canonical(a) !== canonical(b));
}

export function merge(local, cloud, prefer = "device") {
  if (!cloud) return local;
  const [first, second] = prefer === "cloud" ? [cloud, local] : [local, cloud];
  const result = { ...second, ...first };
  for (const key of ["sessions", "routines", "schedule", "exercises"]) {
    result[key] = union(first[key], second[key]);
  }
  result.sessions.sort((a,b) => (a.date || "").localeCompare(b.date || "") || (a.ended || 0) - (b.ended || 0));
  for (const key of ["achievements", "favourites"]) {
    result[key] = [...new Set([...(first[key] || []), ...(second[key] || [])])];
  }
  for (const key of ["profile", "coachProgram"]) {
    result[key] = { ...second[key], ...first[key] };
  }
  // Programme cycles are independent records. Keep both devices' history and
  // review notes, while the selected copy wins when the same cycle differs.
  for (const field of ["history", "reviewHistory"]) {
    const primary = first.coachProgram?.[field];
    const secondary = second.coachProgram?.[field];
    if (Array.isArray(primary) || Array.isArray(secondary)) {
      result.coachProgram[field] = union(primary, secondary, item =>
        item?.cycle != null ? "cycle:" + item.cycle : item?.id || canonical(item)
      );
    }
  }
  // A workout completed offline must never be resurrected as an active workout.
  const [a, b] = activeCopies(first, second, result.sessions);
  result.active = a || b;
  return result;
}

export function removesHistory(from, to) {
  const kept = new Set(to.sessions.map(s => s.id || canonical(s)));
  return from.sessions.some(s => !kept.has(s.id || canonical(s)));
}

// A successful server revision is the only basis for an automatic write.
// After restart the revision survives, but an unknown base never wins a conflict.
export function decide(local, row, revision, lastSynced) {
  if (!local) return row ? "download" : "empty";
  if (!row) return "review";
  const device = canonical(local);
  if (device === canonical(row.data)) return "equal";
  if (revision && row.updated_at === revision && !removesHistory(row.data, local)) return "upload";
  if (lastSynced === device && !local.active && !removesHistory(local, row.data)) return "download";
  return "review";
}
