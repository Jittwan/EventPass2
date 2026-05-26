import Link from "next/link";
import { ArrowRight, FilePlus2, FolderOpen, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EVENT_NAME } from "@/lib/constants";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-4 py-16">
      <div className="mb-10 text-center">
        <p className="text-sm font-medium uppercase tracking-widest text-muted-foreground">
          Event Registration
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">{EVENT_NAME}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
          Register, upload your supporting documents, and get a reference code you can use to
          return and update your submission any time.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="flex flex-col">
          <CardHeader>
            <FilePlus2 className="h-8 w-8 text-primary" />
            <CardTitle className="mt-2">New registration</CardTitle>
            <CardDescription>
              Fill in your details, upload documents, and set a password.
            </CardDescription>
          </CardHeader>
          <CardContent className="mt-auto">
            <Button asChild className="w-full">
              <Link href="/register">
                Start registration <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="flex flex-col">
          <CardHeader>
            <FolderOpen className="h-8 w-8 text-primary" />
            <CardTitle className="mt-2">Manage your submission</CardTitle>
            <CardDescription>
              Already registered? Sign in with your reference code and password.
            </CardDescription>
          </CardHeader>
          <CardContent className="mt-auto">
            <Button asChild variant="outline" className="w-full">
              <Link href="/submission/login">
                Sign in to edit <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="mt-8 text-center">
        <Link
          href="/admin/login"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ShieldCheck className="h-4 w-4" /> Organizer / admin login
        </Link>
      </div>
    </main>
  );
}
