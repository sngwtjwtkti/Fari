import { Suspense } from "react";
import { AuthLanding } from "@/components/auth/AuthLanding";
export const metadata = { title: "Sign in" };
export default function SignIn() { return <Suspense><AuthLanding mode="signin" /></Suspense>; }
