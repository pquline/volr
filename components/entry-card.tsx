import { Disruption } from "@/actions/fetchDisruptions"
import { voteDisruption, type Vote } from "@/actions/voteDisruption"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "@/components/ui/tooltip"
import { logger } from '@/lib/logger'
import { cn } from '@/lib/utils'
import { formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'
import { Bus, ChevronDown, ChevronUp, Clock, MessageSquare, TrainFront, TramFront, type LucideIcon } from 'lucide-react'
import { useLocale, useTranslations } from "next-intl"
import * as React from "react"
import { useEffect, useState } from "react"
import { toast } from "sonner"

interface EntryCardProps {
  entry: Disruption
  isLoading?: boolean
  /** Position in the list, used to stagger the entrance animation */
  index?: number
  onRefresh?: () => void
}

const lineIcons: Record<string, LucideIcon> = {
  bus: Bus,
  tramway: TramFront,
  metro: TrainFront,
  rer: TrainFront,
}

export function EntryCard({ entry, isLoading = false, index = 0, onRefresh }: EntryCardProps) {
  const t = useTranslations("disruptions");
  const tc = useTranslations("common");
  const locale = useLocale();
  const [isSubmitting, setIsSubmitting] = useState(false)
  // Optimistic copies so the card updates instantly after voting
  const [myVote, setMyVote] = useState<Vote | null>(entry.myVote)
  const [votes, setVotes] = useState(entry.votes)

  const lastEditDate = entry.last_edit instanceof Date ? entry.last_edit : new Date(entry.last_edit)
  const LineIcon = lineIcons[entry.lineType ?? ''] ?? TrainFront

  const handleVote = async (clicked: Vote) => {
    // Clicking your current vote again removes it
    const next = myVote === clicked ? null : clicked
    setIsSubmitting(true)
    try {
      const result = await voteDisruption(entry.id, next)
      if (result.success) {
        setMyVote(result.myVote)
        setVotes(result.votes)
        onRefresh?.()
        toast.success(
          next === null ? t("vote.removeSuccess") : next === 'up' ? t("vote.upSuccess") : t("vote.downSuccess")
        )
      } else if (result.status === 429) {
        toast.error(t("vote.tooMany"))
      } else if (result.status === 404) {
        toast.error(t("vote.expired"))
        onRefresh?.()
      } else {
        toast.error(next === null ? t("vote.removeError") : t("vote.error"))
      }
    } catch (error) {
      toast.error(tc("error"))
      logger.error('Error voting:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Keep in sync with fresh data from the list (auto-refresh, other voters)
  useEffect(() => {
    setMyVote(entry.myVote)
    setVotes(entry.votes)
  }, [entry.myVote, entry.votes])

  useEffect(() => {
    if (!isLoading) {
      setIsSubmitting(false)
    }
  }, [isLoading])

  const busy = isSubmitting || isLoading
  const upLabel = myVote === 'up' ? t("vote.removeUpvote") : t("vote.upvote")
  const downLabel = myVote === 'down' ? t("vote.removeDownvote") : t("vote.downvote")

  return (
    <Card
      className="animate-fade-in-up stagger hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md hover:shadow-primary/5"
      style={{ "--i": Math.min(index, 10) } as React.CSSProperties}
    >
      <CardContent className="flex items-stretch gap-4 p-4">
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-primary/10 px-2 py-0.5 font-mono font-semibold text-primary dark:text-tertiary">
              <LineIcon className="h-3.5 w-3.5" aria-hidden />
              {t("card.line", { line: entry.line })}
            </span>
            <time
              dateTime={lastEditDate.toISOString()}
              title={lastEditDate.toLocaleString(locale)}
              className="inline-flex items-center gap-1"
            >
              <Clock className="h-3.5 w-3.5" aria-hidden />
              {formatDistanceToNow(lastEditDate, {
                locale: locale === 'fr' ? fr : undefined,
                addSuffix: true
              })}
            </time>
          </div>
          <h3 className="truncate text-base font-semibold leading-tight" title={entry.station}>
            {entry.station}
          </h3>
          {entry.comment ? (
            <p className="flex items-start gap-2 text-sm text-foreground/80">
              <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
              <span className="line-clamp-3 break-words">{entry.comment}</span>
            </p>
          ) : null}
        </div>

        <div className="flex flex-col items-center justify-center rounded-lg bg-foreground/[0.03] px-1 py-1 dark:bg-foreground/[0.06]">
          <Button
            variant="vote"
            size="icon"
            className={cn("h-11 w-11 md:h-8 md:w-8", myVote === 'up' && "bg-valid/10 text-valid hover:bg-valid/15 hover:text-valid")}
            onClick={() => handleVote('up')}
            disabled={busy}
            aria-label={upLabel}
            aria-pressed={myVote === 'up'}
            title={upLabel}
          >
            <ChevronUp className="!size-5" />
          </Button>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <span
                  key={votes}
                  className={cn(
                    "min-w-[2ch] cursor-default text-center text-sm font-bold tabular-nums animate-pop",
                    votes > 0 && "text-valid",
                    votes < 0 && "text-destructive"
                  )}
                >
                  {votes}
                </span>
              </TooltipTrigger>
              <TooltipContent side="left">
                <p>{t("card.reliability")}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <Button
            variant="vote"
            size="icon"
            className={cn("h-11 w-11 md:h-8 md:w-8", myVote === 'down' && "bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive")}
            onClick={() => handleVote('down')}
            disabled={busy}
            aria-label={downLabel}
            aria-pressed={myVote === 'down'}
            title={downLabel}
          >
            <ChevronDown className="!size-5" />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
