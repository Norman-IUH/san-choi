export function toolSearchValue(value: string) {
  return value.toLocaleLowerCase("vi").normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d").trim();
}

export function toolMatches(query: string, ...fields: string[]) {
  const text = toolSearchValue(fields.join(" "));
  return toolSearchValue(query).split(/\s+/).every(word => text.includes(word));
}
