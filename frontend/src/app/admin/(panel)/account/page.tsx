import type { Metadata } from "next";
import { AdminAccount } from "@/components/admin/AdminAccount";

export const metadata: Metadata = { title: "My account" };

export default function AdminAccountPage() {
  return <AdminAccount />;
}
