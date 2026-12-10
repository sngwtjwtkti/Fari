import { Suspense } from "react";
import { ObjectLab } from "./ObjectLab";
export const metadata = { robots: { index: false } };
export default function Page() { return <Suspense><ObjectLab /></Suspense>; }
