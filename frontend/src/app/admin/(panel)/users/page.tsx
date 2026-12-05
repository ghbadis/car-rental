import type { Metadata } from "next";
import { AdminStaff } from "@/components/admin/AdminStaff";

export const metadata: Metadata = { title: "Staff" };

export default function AdminStaffPage() {
  return <AdminStaff />;
}
