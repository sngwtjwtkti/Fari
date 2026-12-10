import { Suspense } from "react";
import { FilmLab } from "./FilmLab";
export const metadata = { robots: { index: false } };
export default function Page() { return <Suspense><FilmLab /></Suspense>; }
