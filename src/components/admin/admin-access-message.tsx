import Link from "next/link";
import { SignOutButton } from "@clerk/nextjs";
import { AccountButton } from "@/components/auth/account-button";
import { Button } from "@/components/ui/button";

export function AdminAccessMessage({
  unavailable = false,
  inSidebar = false,
}: {
  unavailable?: boolean;
  inSidebar?: boolean;
}) {
  const Container = inSidebar ? "section" : "main";
  const Heading = inSidebar ? "h2" : "h1";

  return (
    <Container
      className={
        inSidebar
          ? "p-6"
          : "flex min-h-dvh items-center justify-center bg-background px-6 text-center"
      }
    >
      {!inSidebar && (
        <div className="absolute top-4 left-4 z-50">
          <AccountButton />
        </div>
      )}
      <div className="max-w-md space-y-4">
        <Heading className="text-2xl font-semibold text-error">
          {unavailable
            ? "Admin is temporarily unavailable"
            : "Admin access required"}
        </Heading>
        <p className="text-muted-foreground">
          {unavailable
            ? "We can’t open the admin area right now. Please try again later."
            : "You’re signed in, but this account doesn’t have admin access. If you believe this is a mistake, contact the site owner or sign out and use your admin account."}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/map">Back to map</Link>
          </Button>
          {!unavailable && (
            <SignOutButton redirectUrl="/map">
              <Button variant="outline">Sign out</Button>
            </SignOutButton>
          )}
        </div>
      </div>
    </Container>
  );
}
