import { DashboardLayout } from "@/layouts/DashboardLayout";
import { useGetMe } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Mail, User, Shield } from "lucide-react";

export default function ProfilePage() {
  const { data: user, isLoading } = useGetMe();

  const roleColor: Record<string, string> = {
    admin: "bg-primary/10 text-primary border-primary/20",
    doctor: "bg-emerald-100 text-emerald-700 border-emerald-200",
    receptionist: "bg-amber-100 text-amber-700 border-amber-200",
  };

  return (
    <DashboardLayout title="Profile">
      <div className="max-w-2xl space-y-6">
        <Card>
          <CardContent className="p-6">
            {isLoading ? (
              <div className="flex items-center gap-6">
                <Skeleton className="h-20 w-20 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-6 w-48" />
                  <Skeleton className="h-4 w-32" />
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-6">
                <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center text-primary text-3xl font-bold flex-shrink-0">
                  {user?.name?.charAt(0) ?? "U"}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-foreground">{user?.name}</h2>
                  <p className="text-muted-foreground">{user?.email}</p>
                  <div className="mt-2">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border capitalize ${roleColor[user?.role ?? ""] || "bg-gray-100 text-gray-600 border-gray-200"}`}>
                      <Shield size={11} className="mr-1.5" />
                      {user?.role}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Account Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { label: "Full Name", value: user?.name, icon: User },
              { label: "Email Address", value: user?.email, icon: Mail },
              { label: "Role", value: user?.role, icon: Shield },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="flex items-start gap-4 py-3 border-b last:border-0">
                <div className="h-8 w-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                  <Icon size={15} className="text-muted-foreground" />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground font-medium">{label}</div>
                  <div className="text-sm font-medium mt-0.5 capitalize">{value ?? "—"}</div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Role Permissions</CardTitle>
          </CardHeader>
          <CardContent>
            {user?.role === "admin" && (
              <ul className="space-y-2 text-sm text-muted-foreground">
                {["Manage all patients and doctors", "View all medical records", "Access billing and reports", "Full system administration"].map((p) => (
                  <li key={p} className="flex items-center gap-2">
                    <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                    {p}
                  </li>
                ))}
              </ul>
            )}
            {user?.role === "doctor" && (
              <ul className="space-y-2 text-sm text-muted-foreground">
                {["View assigned patients", "Add diagnoses and prescriptions", "View appointment schedule", "Add medical records"].map((p) => (
                  <li key={p} className="flex items-center gap-2">
                    <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {p}
                  </li>
                ))}
              </ul>
            )}
            {user?.role === "receptionist" && (
              <ul className="space-y-2 text-sm text-muted-foreground">
                {["Register new patients", "Book and manage appointments", "View patient information", "Basic billing access"].map((p) => (
                  <li key={p} className="flex items-center gap-2">
                    <div className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    {p}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
