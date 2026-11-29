import { notFound } from "next/navigation";
import Link from "next/link";
import { Player } from "@/components/Player";
import { importCambridge } from "@/app/activities/actions";
import { cambridgeEditionSchema, starterPaperSchema, type CambridgeLevel } from "@/lib/games/starters";
import { localPlay } from "@/lib/local-play";
import { cambridgeMaterial } from "@/lib/cambridge-papers";

export type PaperPageProps = {
  params: Promise<{ paper: string }>; searchParams: Promise<{ part?: string | string[]; set?: string | string[] }>;
};

export async function CambridgePaper({ params, searchParams, level }: PaperPageProps & { level: CambridgeLevel }) {
  const [{ paper }, { part, set }] = await Promise.all([params, searchParams]);
  const result = starterPaperSchema.safeParse(paper);
  const edition = cambridgeEditionSchema.safeParse(set ?? "1");
  if (!result.success || !edition.success || (part !== undefined && (typeof part !== "string" || !/^[1-7]$/.test(part)))) notFound();
  const number = part === undefined ? undefined : Number(part);
  const sample = cambridgeMaterial(level, result.data, number, edition.data);
  if (!sample) notFound();
  return <div className="immersive-page stack">
    <Player {...localPlay(sample.template, sample.items)} title={sample.title} description={number ? sample.label : undefined}
      backHref={`/samples/cambridge-${level}${edition.data === "2" ? "?set=2" : ""}`}
      cambridgeDraft={number === undefined ? `${level}/${result.data}${edition.data === "2" ? "/2" : ""}` : undefined}/>
    <div className="starter-import inline-actions">
      <form action={importCambridge.bind(null, level, paper, number, edition.data)}><button className="button">Lưu vào thư viện giáo viên</button></form>
      <Link className="button" href={`/teaching/print/cambridge/${level}?paper=${paper}${number ? `&part=${number}` : ""}${edition.data === "2" ? "&set=2" : ""}`}>In đề Cambridge</Link>
    </div>
  </div>;
}
