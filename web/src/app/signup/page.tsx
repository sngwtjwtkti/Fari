import { Suspense } from "react";
import { AuthLanding } from "@/components/auth/AuthLanding";
export const metadata = { title: "Get started" };
export default function SignUp() { return <Suspense><AuthLanding mode="signup" /></Suspense>; }
