import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLogin } from "@workspace/api-client-react";
import { useAuth } from "@/context/AuthContext";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ActivitySquare, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});
type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const { setUser } = useAuth();
  const [, setLocation] = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const loginMutation = useLogin();

  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    try {
      const result = await loginMutation.mutateAsync({ data });
      setUser(result.user);
      toast.success(`Welcome back, ${result.user.name}`);
      setLocation("/dashboard");
    } catch {
      toast.error("Invalid email or password");
    }
  };

  const fillDemo = (role: string) => {
    const creds = {
      admin: { email: "admin@hospital.com", password: "admin123" },
      doctor: { email: "sarah.johnson@hospital.com", password: "doctor123" },
      receptionist: { email: "reception@hospital.com", password: "recept123" },
    }[role];
    if (creds) {
      onSubmit(creds);
    }
  };

  return (
    <div className="min-h-screen flex bg-background">
      <div className="hidden lg:flex lg:w-1/2 bg-primary flex-col items-center justify-center p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary to-primary/70" />
        <div className="relative z-10 text-center text-primary-foreground max-w-md">
          <div className="mx-auto mb-6 bg-primary-foreground/10 p-4 rounded-2xl w-fit backdrop-blur-sm">
            <ActivitySquare size={48} />
          </div>
          <h1 className="text-4xl font-bold mb-4">Nexus Health</h1>
          <p className="text-xl opacity-80 mb-8">Integrated Hospital Management System</p>
          <div className="grid grid-cols-2 gap-4 text-left">
            {[
              { label: "Patient Records", desc: "Comprehensive digital records" },
              { label: "Smart Scheduling", desc: "Appointment management" },
              { label: "Medical History", desc: "Complete clinical records" },
              { label: "Billing & Finance", desc: "Integrated billing system" },
            ].map((item) => (
              <div key={item.label} className="bg-primary-foreground/10 rounded-xl p-4 backdrop-blur-sm">
                <div className="font-semibold text-sm">{item.label}</div>
                <div className="text-xs opacity-70 mt-1">{item.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center gap-2 mb-8 text-primary font-bold text-xl">
            <ActivitySquare size={28} />
            <span>Nexus Health</span>
          </div>

          <div>
            <h2 className="text-3xl font-bold text-foreground">Sign in</h2>
            <p className="mt-2 text-muted-foreground">Access your hospital management dashboard</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email">Email address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@hospital.com"
                  className="pl-10"
                  {...register("email")}
                />
              </div>
              {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  className="pl-10 pr-10"
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
            </div>
            <Button type="submit" className="w-full" disabled={loginMutation.isPending}>
              {loginMutation.isPending ? (
                <span className="flex items-center gap-2">
                  <div className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  Signing in...
                </span>
              ) : "Sign in"}
            </Button>
          </form>

          <Card className="border-dashed">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Demo Credentials</CardTitle>
              <CardDescription className="text-xs">Click a role to sign in instantly</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 pt-0">
              {[
                { role: "admin", label: "Admin", email: "admin@hospital.com", color: "bg-primary/10 text-primary border-primary/20" },
                { role: "doctor", label: "Doctor", email: "sarah.johnson@hospital.com", color: "bg-emerald-500/10 text-emerald-700 border-emerald-200" },
                { role: "receptionist", label: "Receptionist", email: "reception@hospital.com", color: "bg-amber-500/10 text-amber-700 border-amber-200" },
              ].map((d) => (
                <button
                  key={d.role}
                  onClick={() => fillDemo(d.role)}
                  className={`w-full text-left px-3 py-2 rounded-lg border text-xs flex justify-between items-center hover:opacity-80 transition-opacity ${d.color}`}
                >
                  <span className="font-semibold">{d.label}</span>
                  <span className="opacity-60">{d.email}</span>
                </button>
              ))}
            </CardContent>
          </Card>

          <p className="text-center text-sm text-muted-foreground">
            New staff member?{" "}
            <Link href="/signup" className="text-primary font-medium hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
