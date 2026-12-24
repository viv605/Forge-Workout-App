import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createMcpHandler, McpServer } from "npm:@modelcontextprotocol/server@^2.0.0";
import { pipeline } from "npm:@supabase/middleware@1";
import { withOAuthProtectedResource, withSupabase } from "npm:@supabase/server@1";
import { z } from "npm:zod@^4.3.6";

type ForgeData = {
  profile?: { name?: string; unit?: string };
  sessions?: Array<Record<string, unknown>>;
  routines?: Array<Record<string, unknown>>;
  schedule?: Array<Record<string, unknown>>;
  exercises?: Array<Record<string, unknown>>;
  achievements?: string[];
  coachProgram?: Record<string, unknown>;
};

async function loadForgeData(supabase: any): Promise<{ data: ForgeData | null; updatedAt: string | null }> {
  const { data, error } = await supabase
    .from("forge_user_data")
    .select("data,updated_at")
    .maybeSingle();
  if (error) throw new Error("Could not read FORGE workout data: " + error.message);
  return {
    data: (data?.data as ForgeData | undefined) ?? null,
    updatedAt: data?.updated_at ?? null,
  };
}

function textResult(value: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(value) }] };
}

Deno.serve(
  pipeline(
    [
      // Publishes OAuth protected-resource metadata and the 401 challenge.
      withOAuthProtectedResource(),
      // Validates the caller's OAuth token and scopes database access to that user.
      withSupabase({ auth: "user" }),
    ],
    async (req, { supabase }) => {
      const handler = createMcpHandler(() => {
        const server = new McpServer({ name: "forge-workouts", version: "1.0.0" });

        server.registerTool(
          "get_workout_summary",
          {
            title: "Get FORGE workout summary",
            description: "Read the signed-in user's FORGE workout totals, profile preferences and recent sessions. This tool is read-only.",
            inputSchema: z.object({}),
            annotations: { readOnlyHint: true, openWorldHint: false },
          },
          async () => {
            const { data, updatedAt } = await loadForgeData(supabase);
            const sessions = Array.isArray(data?.sessions) ? data.sessions : [];
            const completedSets = sessions.reduce((total, session) => {
              const exercises = Array.isArray(session.exercises) ? session.exercises as Array<Record<string, unknown>> : [];
              return total + exercises.reduce((exerciseTotal, exercise) => {
                const sets = Array.isArray(exercise.sets) ? exercise.sets as Array<Record<string, unknown>> : [];
                return exerciseTotal + sets.filter(set => set.done === true).length;
              }, 0);
            }, 0);
            return textResult({
              profile: { displayName: data?.profile?.name || null, weightUnit: data?.profile?.unit || "kg" },
              totalWorkouts: sessions.length,
              completedSets,
              savedRoutines: Array.isArray(data?.routines) ? data.routines.length : 0,
              scheduledWorkouts: Array.isArray(data?.schedule) ? data.schedule.length : 0,
              achievements: Array.isArray(data?.achievements) ? data.achievements : [],
              recentSessions: sessions.slice(-5).reverse(),
              updatedAt,
            });
          }
        );

        server.registerTool(
          "get_workout_history",
          {
            title: "Get FORGE workout history",
            description: "Read recent completed workouts from the signed-in user's FORGE account. Returns at most 50 sessions. This tool is read-only.",
            inputSchema: z.object({ limit: z.number().int().min(1).max(50).default(20) }),
            annotations: { readOnlyHint: true, openWorldHint: false },
          },
          async ({ limit }) => {
            const { data, updatedAt } = await loadForgeData(supabase);
            const sessions = Array.isArray(data?.sessions) ? data.sessions : [];
            return textResult({
              sessions: sessions.slice(-limit).reverse(),
              returned: Math.min(limit, sessions.length),
              total: sessions.length,
              updatedAt,
            });
          }
        );

        server.registerTool(
          "get_saved_routines",
          {
            title: "Get FORGE saved routines",
            description: "Read the signed-in user's saved workout routines and exercise names. This tool is read-only.",
            inputSchema: z.object({}),
            annotations: { readOnlyHint: true, openWorldHint: false },
          },
          async () => {
            const { data, updatedAt } = await loadForgeData(supabase);
            const exercises = Array.isArray(data?.exercises) ? data.exercises : [];
            const names = new Map<string, string>(exercises.map(exercise => [String(exercise.id), String(exercise.name || "Exercise")] as [string, string]));
            const routines = (Array.isArray(data?.routines) ? data.routines : []).map(routine => ({
              id: routine.id,
              name: routine.name,
              exercises: (Array.isArray(routine.exercises) ? routine.exercises as Array<Record<string, unknown>> : []).map(entry => ({
                exercise: names.get(String(entry.exerciseId)) || "Unknown exercise",
                sets: entry.sets,
              })),
            }));
            return textResult({ routines, updatedAt });
          }
        );

        server.registerTool(
          "get_training_schedule",
          {
            title: "Get FORGE training schedule",
            description: "Read the signed-in user's scheduled workouts and routine names. This tool is read-only.",
            inputSchema: z.object({}),
            annotations: { readOnlyHint: true, openWorldHint: false },
          },
          async () => {
            const { data, updatedAt } = await loadForgeData(supabase);
            const routines = new Map<string, string>((Array.isArray(data?.routines) ? data.routines : []).map(routine => [String(routine.id), String(routine.name || "Workout")] as [string, string]));
            const schedule = (Array.isArray(data?.schedule) ? data.schedule : []).map(item => ({
              date: item.date,
              routine: routines.get(String(item.routineId)) || "Unknown routine",
            }));
            return textResult({ schedule, updatedAt });
          }
        );

        return server;
      });
      return handler.fetch(req);
    }
  )
);
