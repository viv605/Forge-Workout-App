// One completion path for quick, routine, coach and round-based workouts.
(() => {
  let finishing = false;

  function inspect(session) {
    let completed = 0, total = 0, pending = 0, first;
    session.exercises.forEach((entry, i) => {
      entry.sets.forEach((set, j) => {
        total++;
        if (set.done) {
          completed++;
        } else if ([set.weight, set.reps].some(value => String(value ?? "").trim())) {
          // Coach targets can be prefilled. Never infer completion from a value.
          pending++;
          if (!first) first = { i, j };
        }
      });
    });
    return { completed, total, pending, first };
  }

  async function confirmFinish(session, counts) {
    const { completed, total, pending, first } = counts;
    if (completed && !pending) return true;
    const message = pending
      ? completed + " of " + total + " sets checked. " + pending +
        (pending === 1 ? " unchecked set has" : " unchecked sets have") +
        " values. Only checked sets count towards progress. All entries will stay in history."
      : "No sets are marked complete. Save this workout anyway?";
    const confirmed = await window.forgeConfirm(message, {
      title: pending ? "Review unchecked sets?" : "Finish without completed sets?",
      cancelLabel: pending ? "REVIEW SETS" : "GO BACK",
      confirmLabel: "FINISH ANYWAY"
    });
    if (!confirmed && first && db.active === session) {
      if (session.roundView) {
        session.roundIndex = first.j;
        renderSessionModal();
        // Let the list finish restoring its scroll position before jumping to the set.
        await Promise.resolve();
        if (db.active !== session) return false;
      }
      const field = session.roundView ? "circuit-done" : "done";
      const coords = first.i + "-" + first.j;
      // A single remaining exercise uses the list even if round view was selected.
      const checkbox = document.querySelector('[data-' + field + '="' + coords + '"]') ||
        document.querySelector('[data-done="' + coords + '"]');
      checkbox?.focus({ preventScroll: true });
      checkbox?.scrollIntoView({ block: "center" });
    }
    return confirmed;
  }

  function showSummary(saved, counts, records) {
    const intensity = saved.intensity === null ? "Not rated" : saved.intensity + "/10";
    const stats = [
      ["Duration", saved.duration + " min"],
      ["Completed sets", counts.completed + "/" + counts.total],
      ["Exercises", saved.exercises.length],
      ["Intensity", intensity],
    ];
    const cards = stats.map(([label, value]) =>
      '<div class="stat-card"><div class="stat-label">' + label + '</div><strong>' +
      esc(value) + '</strong></div>').join("");
    const bests = records.map(record =>
      '<p class="muted">' + esc(record.name) + ' · ' +
      (record.weight > 0 ? record.weight + " " + esc(db.profile.unit) + " × " : "") +
      esc(record.quantity) + '</p>').join("");
    modal('<div class="eyebrow" id="workoutStage">SESSION COMPLETE</div><h2 id="workoutSummaryTitle" tabindex="-1">' + esc(saved.name) +
      '</h2><div class="stats-grid">' + cards + '</div>' +
      (bests ? '<div class="panel"><b>PERSONAL RECORDS · ' + records.length + '</b>' + bests + '</div>' : "") +
      '<p id="workoutSyncStatus" class="forge-sync-note" data-sync-note role="status" aria-atomic="true"></p>' +
      '<button class="primary full" id="closeWorkoutSummary" aria-label="Done, close workout summary" aria-describedby="workoutSyncStatus">DONE</button>');
    const note = document.querySelector("#modalContent [data-sync-note]");
    const home = document.querySelector("#homeSync");
    note.textContent = home.textContent;
    note.dataset.state = home.dataset.state || "";
    document.querySelector("#modalContent").scrollTop = 0;
    document.querySelector("#closeWorkoutSummary").onclick = closeModal;
  }

  window.forgeFinishWorkout = async session => {
    if (finishing || !session || session !== db.active || session.pausedAt) return;
    finishing = true;
    try {
      const counts = inspect(session);
      if (!await confirmFinish(session, counts) || session !== db.active || session.pausedAt) return;
      if (session.id && db.sessions.some(previous => previous.id === session.id)) {
        return window.forgeAlert("A saved workout has this ID already. Export a backup before resolving it in Profile.",
          { title: "Workout already saved" });
      }
      const ended = Date.now();
      const rating = Number(session.intensity);
      const saved = {
        id: session.id, name: session.name, date: dateKey(new Date(ended)), started: session.started, ended,
        duration: Math.max(0, Math.round((ended - session.started) / 60000)),
        exercises: JSON.parse(JSON.stringify(session.exercises)),
        notes: session.notes || "", feedback: session.feedback || "",
        warmupDone: !!session.warmupDone, cooldownDone: !!session.cooldownDone,
        intensity: Number.isInteger(rating) && rating >= 1 && rating <= 10 ? rating : null
      };
      const records = window.forgeSessionRecords(saved);
      // Do not clear the active session in memory until the entire write succeeds.
      const next = { ...db, active: null, sessions: [...db.sessions, saved] };
      try {
        forgeStore.write(JSON.stringify(next));
      } catch {
        return window.forgeAlert("Keep this tab open. Your entries are still here. Check device storage and other FORGE tabs before retrying.",
          { title: "Workout could not be saved" });
      }
      db = next;
      // Replace the workout in place so focus goes straight to the summary.
      render();
      showSummary(saved, counts, records);
    } finally {
      finishing = false;
    }
  };
})();
