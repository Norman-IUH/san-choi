import { isTemplate, type Item, type Template } from "@/lib/game";
import { practiceModeSchema, type PracticeMode } from "@/lib/games/practice";
import type { defaultRubric } from "@/lib/games/productive";
import type { FormFields } from "./Editor";

export type EditorDraft = {
  template: Template;
  mode?: PracticeMode;
  values: FormFields;
  rubric: ReturnType<typeof defaultRubric>;
  stimulus: { stimulus: string; stimulusKind: NonNullable<NonNullable<Item["practice"]>["stimulusKind"]>; stimulusImage?: string };
};

const key = (scope: string) => `san-choi:editor:v1:${scope}`;

export function readEditorDraft(scope: string): EditorDraft | null {
  try {
    const raw = sessionStorage.getItem(key(scope));
    if (!raw || raw.length > 900_000) return null;
    const draft = JSON.parse(raw) as EditorDraft;
    if (!draft || !isTemplate(draft.template) || (draft.mode && !practiceModeSchema.safeParse(draft.mode).success) ||
        typeof draft.values?.title !== "string" || !Array.isArray(draft.values.content) || draft.values.content.length > 60 ||
        draft.values.content.some(row => !row || typeof row.prompt !== "string" || typeof row.answers !== "string" || typeof row.options !== "string") ||
        !Array.isArray(draft.rubric) || typeof draft.stimulus?.stimulus !== "string") return null;
    return draft;
  } catch { return null; }
}

export function writeEditorDraft(scope: string, draft: EditorDraft | null) {
  try {
    if (!draft) sessionStorage.removeItem(key(scope));
    else sessionStorage.setItem(key(scope), JSON.stringify(draft));
    return true;
  } catch { return false; }
}
