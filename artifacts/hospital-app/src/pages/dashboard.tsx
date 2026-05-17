import { DashboardLayout } from "@/layouts/DashboardLayout";
import { useGetDashboardStats, useGetRecentAppointments, useGetRevenueByMonth, useGetAppointmentTrends } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { AreaChart, Area, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Users, Stethoscope, Calendar, DollarSign, Clock, AlertCircle } from "lucide-react";

function StatusBadge({ status }: { status: string }) {
  const variants: Record<string, string> = {
    scheduled: "bg-blue-100 text-blue-700 border-blue-200",
    completed: "bg-emerald-100 text-emerald-700 border-emerald-200",
    cancelled: "bg-red-100 text-red-700 border-red-200",
    "no-show": "bg-orange-100 text-orange-700 border-orange-200",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${variants[status] || "bg-gray-100 text-gray-600 border-gray-200"}`}>
      {status}
    </span>
  );
}

export default function DashboardPage() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: recentApts, isLoading: aptyLoading } = useGetRecentAppointments();
  const { data: revenue } = useGetRevenueByMonth();
  const { data: trends } = useGetAppointmentTrends();

  const statCards = [
    { label: "Total Patients", value: stats?.totalPatients ?? 0, icon: Users, color: "text-primary", bg: "bg-primary/10" },
    { label: "Total Doctors", value: stats?.totalDoctors ?? 0, icon: Stethoscope, color: "text-emerald-600", bg: "bg-emerald-100" },
    { label: "Total Appointments", value: stats?.totalAppointments ?? 0, icon: Calendar, color: "text-blue-600", bg: "bg-blue-100" },
    { label: "Total Revenue", value: stats ? `$${Number(stats.totalRevenue).toLocaleString()}` : "$0", icon: DollarSign, color: "text-amber-600", bg: "bg-amber-100" },
  ];

  return (
    <DashboardLayout title="Dashboard">
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {statCards.map((card) => (
            <Card key={card.label} className="relative overflow-hidden">
              <CardContent className="p-6">
                {statsLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-8 w-16" />
                  </div>
                ) : (
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground font-medium">{card.label}</p>
                      <p className="text-3xl font-bold mt-1 text-foreground">{card.value}</p>
                    </div>
                    <div className={`p-3 rounded-xl ${card.bg}`}>
                      <card.icon className={`h-5 w-5 ${card.color}`} />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Today's Overview</CardTitle>
              <CardDescription>Appointments & billing status</CardDescription>
            </CardHeader>
            <CardContent>
              {statsLoading ? <Skeleton className="h-32" /> : (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">Today's Appointments</span>
                    </div>
                    <div className="text-2xl font-bold text-foreground">{stats?.todayAppointments ?? 0}</div>
                    <div className="space-y-1.5">
                      {Object.entries(stats?.appointmentsByStatus ?? {}).map(([s, c]) => (
                        <div key={s} className="flex justify-between text-xs">
                          <span className="text-muted-foreground capitalize">{s}</span>
                          <span className="font-medium">{Number(c)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-amber-500" />
                      <span className="text-sm text-muted-foreground">Pending Bills</span>
                    </div>
                    <div className="text-2xl font-bold text-amber-600">{stats?.pendingBills ?? 0}</div>
                    <p className="text-xs text-muted-foreground">Bills awaiting payment</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Appointment Trends</CardTitle>
              <CardDescription>Last 30 days</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={140}>
                <LineChart data={trends ?? []}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(5)} />
                  <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ fontSize: 12, borderRadius: 8 }}
                    labelFormatter={(l) => `Date: ${l}`}
                  />
                  <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Monthly Revenue</CardTitle>
            <CardDescription>Paid billing revenue over the past 12 months</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={revenue ?? []}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}`} />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 8 }}
                  formatter={(v) => [`$${Number(v).toLocaleString()}`, "Revenue"]}
                />
                <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#revGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Appointments</CardTitle>
            <CardDescription>Latest scheduled and completed visits</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {aptyLoading ? (
              <div className="p-6 space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="px-6 py-3 font-medium">Patient</th>
                      <th className="px-6 py-3 font-medium">Doctor</th>
                      <th className="px-6 py-3 font-medium">Date</th>
                      <th className="px-6 py-3 font-medium">Time</th>
                      <th className="px-6 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(recentApts ?? []).map((apt) => (
                      <tr key={apt.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-6 py-3 font-medium">{apt.patientName}</td>
                        <td className="px-6 py-3 text-muted-foreground">
                          <div>{apt.doctorName}</div>
                          <div className="text-xs opacity-70">{apt.doctorSpecialization}</div>
                        </td>
                        <td className="px-6 py-3">{apt.date}</td>
                        <td className="px-6 py-3">{apt.time}</td>
                        <td className="px-6 py-3"><StatusBadge status={apt.status} /></td>
                      </tr>
                    ))}
                    {(!recentApts || recentApts.length === 0) && (
                      <tr><td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">No recent appointments</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
