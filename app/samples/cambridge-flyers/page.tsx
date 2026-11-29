import { CambridgeLibrary, type CambridgeLibraryProps } from "../cambridge-library";

export const metadata = { title: "Cambridge A2 Flyers" };
export default function Flyers(props: CambridgeLibraryProps) { return <CambridgeLibrary {...props} level="flyers"/>; }
