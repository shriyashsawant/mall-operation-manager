import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { getLoginUrl } from "@/const";
import { useLocation } from "wouter";
import { useEffect } from "react";
import { CheckCircle2, MapPin, Camera, BarChart3, Bell, Zap } from "lucide-react";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (isAuthenticated && user) {
      // Redirect based on role
      if (user.role === "manager" || user.role === "admin") {
        setLocation("/manager/dashboard");
      } else if (user.role === "supervisor") {
        setLocation("/supervisor/tasks");
      }
    }
  }, [isAuthenticated, user, setLocation]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center">
        <div className="animate-pulse">
          <div className="h-12 w-12 bg-accent rounded-full"></div>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return null; // Will redirect via useEffect
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      {/* Navigation */}
      <nav className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-accent-foreground" />
            </div>
            <span className="font-bold text-lg">Proof of Presence</span>
          </div>
          <Button onClick={() => (window.location.href = getLoginUrl())}>
            Sign In
          </Button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="container py-20 md:py-32">
        <div className="max-w-3xl">
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight mb-6 text-balance">
            Real-Time Task Verification for Multi-Store Operations
          </h1>
          <p className="text-xl text-muted-foreground mb-8 text-balance">
            Ensure supervisors complete tasks on-site with verified proof. Get full oversight, analytics, and AI-powered insights across your entire mall portfolio.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <Button
              size="lg"
              onClick={() => (window.location.href = getLoginUrl())}
              className="bg-accent hover:bg-accent/90"
            >
              Get Started
            </Button>
            <Button size="lg" variant="outline">
              Learn More
            </Button>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="container py-20">
        <h2 className="text-3xl font-bold mb-12 text-center">Powerful Features</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {/* Feature 1 */}
          <div className="card-elevated p-6">
            <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center mb-4">
              <MapPin className="w-6 h-6 text-accent" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Geofencing & QR Verification</h3>
            <p className="text-muted-foreground">
              Dual verification with GPS geofencing and physical QR code scanning ensures supervisors are actually on-site.
            </p>
          </div>

          {/* Feature 2 */}
          <div className="card-elevated p-6">
            <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center mb-4">
              <Camera className="w-6 h-6 text-accent" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Photo Evidence</h3>
            <p className="text-muted-foreground">
              Capture before/after photos with automatic GPS timestamps. AI validates image quality and relevance.
            </p>
          </div>

          {/* Feature 3 */}
          <div className="card-elevated p-6">
            <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center mb-4">
              <BarChart3 className="w-6 h-6 text-accent" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Advanced Analytics</h3>
            <p className="text-muted-foreground">
              Real-time dashboards, performance leaderboards, and heatmaps showing task completion and incident hotspots.
            </p>
          </div>

          {/* Feature 4 */}
          <div className="card-elevated p-6">
            <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center mb-4">
              <Bell className="w-6 h-6 text-accent" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Smart Notifications</h3>
            <p className="text-muted-foreground">
              SMS alerts for urgent overdue tasks and email summaries for end-of-day reports and weekly insights.
            </p>
          </div>

          {/* Feature 5 */}
          <div className="card-elevated p-6">
            <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center mb-4">
              <Zap className="w-6 h-6 text-accent" />
            </div>
            <h3 className="font-semibold text-lg mb-2">AI-Powered Insights</h3>
            <p className="text-muted-foreground">
              Gemini 3 Flash analyzes rejection patterns, identifies recurring issues, and generates smart recommendations.
            </p>
          </div>

          {/* Feature 6 */}
          <div className="card-elevated p-6">
            <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center mb-4">
              <CheckCircle2 className="w-6 h-6 text-accent" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Approval Workflows</h3>
            <p className="text-muted-foreground">
              Multi-stage task pipeline with manager comments, rejection reasons, and full audit trails.
            </p>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container py-20 bg-gradient-to-r from-accent/10 to-accent/5 rounded-2xl border border-accent/20">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold mb-4">Ready to Transform Your Operations?</h2>
          <p className="text-lg text-muted-foreground mb-8">
            Join leading mall operators who trust Proof of Presence for real-time task verification and compliance.
          </p>
          <Button
            size="lg"
            onClick={() => (window.location.href = getLoginUrl())}
            className="bg-accent hover:bg-accent/90"
          >
            Start Free Trial
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-background/50 mt-20">
        <div className="container py-8 text-center text-muted-foreground">
          <p>&copy; 2026 Proof of Presence. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
