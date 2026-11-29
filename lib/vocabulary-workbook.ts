import writeXlsxFile from "write-excel-file/node";
import { literalSheet } from "./xlsx";
import { bankColumns, type BankWord } from "./vocabulary-bank";

export function vocabularyRows(words: BankWord[]) {
  return [[...bankColumns], ...words.map(word => bankColumns.map(column => word[column] ?? ""))];
}

export function vocabularyWorkbook(words: BankWord[]) {
  return writeXlsxFile([literalSheet("Từ vựng", vocabularyRows(words), [24, 31, 21, 24, 17, 20, 47, 39, 20, 47])]);
}
