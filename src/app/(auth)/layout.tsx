import Link from "next/link";
import { Brand } from "@/components/shared/brand";
export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className="auth-layout"><header className="auth-top"><Brand /><Link className="text-link" href="/">Back to bookstore</Link></header>{children}</div>;
}
