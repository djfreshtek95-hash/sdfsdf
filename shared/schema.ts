import { pgTable, text, serial, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const presets = pgTable("presets", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  // Stores all synth parameters: oscillator type, envelope, filter, effects
  settings: jsonb("settings").notNull().$type<{
    oscillator: { type: string; detune: number };
    envelope: { attack: number; decay: number; sustain: number; release: number };
    filter: { frequency: number; type: string; Q: number };
    lfo: { frequency: number; depth: number; target: string };
    effects: { delay: { wet: number; delayTime: number; feedback: number }; reverb: { wet: number; decay: number } };
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertPresetSchema = createInsertSchema(presets).omit({ 
  id: true, 
  createdAt: true 
});

export type Preset = typeof presets.$inferSelect;
export type InsertPreset = z.infer<typeof insertPresetSchema>;
