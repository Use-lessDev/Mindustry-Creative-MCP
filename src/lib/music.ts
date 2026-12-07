export type MusicRole = "lead" | "bass" | "harmony" | "drums";

export interface MusicBlueprintInput {
  title: string;
  bpm: number;
  key: string;
  scale: string;
  style: string;
  measures: number;
  roles: MusicRole[];
}

export function createMusicBlueprint(input: MusicBlueprintInput) {
  if (!Number.isInteger(input.bpm) || input.bpm < 40 || input.bpm > 240) {
    throw new Error("bpm must be an integer between 40 and 240");
  }
  if (!Number.isInteger(input.measures) || input.measures < 1 || input.measures > 256) {
    throw new Error("measures must be an integer between 1 and 256");
  }
  if (input.roles.length === 0) throw new Error("select at least one track role");

  const roleDescriptions: Record<MusicRole, string> = {
    lead: "Main melodic voice; carry the recognizable motif.",
    bass: "Low-frequency foundation; reinforce the harmonic rhythm.",
    harmony: "Chordal or atmospheric layer; support the mood without masking the lead.",
    drums: "Percussion groove; establish pulse and transitions."
  };

  return {
    schemaVersion: 1,
    title: input.title.trim() || "Untitled Mindustry Track",
    tempo: { bpm: input.bpm, timeSignature: "4/4" },
    harmony: { key: input.key, scale: input.scale },
    style: input.style,
    length: { measures: input.measures, beats: input.measures * 4 },
    tracks: [...new Set(input.roles)].map((role, index) => ({
      id: `track-${index + 1}`,
      role,
      description: roleDescriptions[role],
      instrumentHint: ({
        lead: "Choose a clear synth, mallet, or plucked instrument.",
        bass: "Choose a mono synth bass or muted low instrument.",
        harmony: "Choose a warm pad, strings, or soft keys.",
        drums: "Choose a compact electronic or acoustic kit."
      } satisfies Record<MusicRole, string>)[role]
    })),
    daw: {
      target: "openDAW",
      status: "blueprint-only",
      note: "This is an editable arrangement specification, not yet an openDAW project or rendered audio file."
    }
  };
}
