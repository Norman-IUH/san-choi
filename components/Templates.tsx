import { demos } from "@/lib/demo";
import { isWordTemplate } from "@/lib/games/word-templates";
import { isPuzzleTemplate } from "@/lib/games/puzzle-templates";
import { isArcadeTemplate } from "@/lib/games/arcade-templates";
import { TemplateGallery } from "./TemplateGallery";

const cards = demos.map(({ id, title, demoTitle, color }) => ({
  id, title, demoTitle, color,
  group: isArcadeTemplate(id) ? "arcade" : isWordTemplate(id) ? "word" : isPuzzleTemplate(id) ? "puzzle" : "classroom",
}));

export function Templates({ creator = false }: { creator?: boolean }) {
  return <TemplateGallery creator={creator} cards={cards}/>;
}
