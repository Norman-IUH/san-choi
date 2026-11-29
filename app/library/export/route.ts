import { account } from "@/lib/supabase";
import { csv } from "@/lib/csv";
import { vocabularyCatalog } from "@/lib/vocabulary-catalog";
import { listBankWords } from "@/lib/vocabulary-server";
import { vocabularyRows, vocabularyWorkbook } from "@/lib/vocabulary-workbook";

export async function GET(request: Request) {
  const { db, user } = await account(true);
  const words = [...vocabularyCatalog, ...await listBankWords(db, user.id)];
  if (new URL(request.url).searchParams.get("format") === "xlsx") {
    return new Response(new Uint8Array(await vocabularyWorkbook(words).toBuffer()), { headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="san-choi-vocabulary.xlsx"', "Cache-Control": "private, no-store",
    } });
  }
  return new Response(csv(vocabularyRows(words)), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="san-choi-vocabulary.csv"',
      "Cache-Control": "private, no-store" },
  });
}
