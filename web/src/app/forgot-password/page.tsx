import { redirect } from "next/navigation";
// Fari signs people in with a 6-digit code, so there's no password to reset.
export default function ForgotPassword() { redirect("/signin"); }
