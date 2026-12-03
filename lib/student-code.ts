import { createHash, createHmac, randomBytes } from "node:crypto";

export const newStudentCode = () => randomBytes(15).toString("base64url");
export const studentCodeHash = (code: string) => createHash("sha256").update(code).digest("hex");

export function classroomEntryScopes(key: string, network: string, classroom: string, target: string, codeHash: string) {
  return [`network:${network}`, `classroom:${classroom}`, `target:${target}`, `code:${classroom}:${codeHash}`]
    .map(scope => createHmac("sha256", key).update("classroom-entry:" + scope).digest("hex"));
}
