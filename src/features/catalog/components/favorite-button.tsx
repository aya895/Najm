"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/class-names";
import { toggleFavoriteAction } from "../actions";

/**
 * Favorite toggle for an object. Guests are sent to sign in (favorites live on the profile);
 * signed-in visitors toggle instantly and the server revalidates the observatory.
 */
export function FavoriteButton({
  objectId,
  objectName,
  initialFavorited,
  signedIn,
  nextPath,
  className,
}: {
  objectId: string;
  objectName: string;
  initialFavorited: boolean;
  signedIn: boolean;
  nextPath?: string;
  className?: string;
}) {
  const router = useRouter();
  const [favorited, setFavorited] = React.useState(initialFavorited);
  const [pending, setPending] = React.useState(false);

  React.useEffect(() => {
    setFavorited(initialFavorited);
  }, [initialFavorited]);

  if (!signedIn) {
    return (
      <Button asChild variant="ghost" className={cn("w-full", className)} data-testid="favorite-signin-link">
        <Link href={`/login?next=${encodeURIComponent(nextPath ?? `/catalog/${objectId}`)}`}>
          <Heart className="size-4" aria-hidden="true" /> Sign in to save favorite
        </Link>
      </Button>
    );
  }

  const toggle = async () => {
    setPending(true);
    const previous = favorited;
    setFavorited(!previous);
    try {
      const response = await toggleFavoriteAction(objectId);
      if (!response.ok) {
        setFavorited(previous);
        toast.error(response.message);
        return;
      }
      setFavorited(response.favorited);
      toast.success(response.favorited ? `${objectName} added to favorites` : `${objectName} removed from favorites`, {
        description: response.favorited ? "Find it in your observatory under Favorite objects." : undefined,
      });
      router.refresh();
    } catch {
      setFavorited(previous);
      toast.error("Your favorites could not be updated right now. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <Button
      variant="secondary"
      onClick={() => void toggle()}
      disabled={pending}
      aria-pressed={favorited}
      data-testid="favorite-button"
      className={cn(
        "w-full",
        favorited && "border border-cream/55 bg-cream/12 text-cream hover:bg-cream/18",
        className,
      )}
    >
      <Heart className={cn("size-4", favorited && "fill-current")} aria-hidden="true" />
      {pending ? "Saving…" : favorited ? "Saved to favorites" : "Add to favorites"}
    </Button>
  );
}
