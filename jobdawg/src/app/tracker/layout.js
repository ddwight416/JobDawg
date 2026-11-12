import ProtectedRoute from "@/components/ProtectedRoute";

export default function TrackerLayout({ children }) {
  return <ProtectedRoute>{children}</ProtectedRoute>;
}