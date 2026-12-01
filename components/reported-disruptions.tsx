"use client";

import { useState, useEffect, KeyboardEvent, useRef } from "react";
import { EntryCard } from "./entry-card";
import { SkeletonCard } from "./skeleton-card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ArrowUpDown, ArrowUp, ArrowDown, CheckCircle2, Search, SearchX } from "lucide-react";
import { fetchDisruptions, Disruption } from "@/actions/fetchDisruptions";
import { useCity } from "./city-toggle";
import { useTranslations } from "next-intl";
import React from "react";

type SortField = "line" | "station" | "votes";

const REFRESH_INTERVAL_MS = 60_000;
type SortDirection = "asc" | "desc";

const sanitizeText = (text: string) => {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
};

interface ReportedDisruptionsProps {
  lastUpdate?: number;
}

export default function ReportedDisruptions({
  lastUpdate,
}: ReportedDisruptionsProps) {
  const t = useTranslations("disruptions");
  const { city, isLoading: isCityLoading } = useCity();
  const [originalEntries, setOriginalEntries] = useState<Disruption[]>([]);
  const [filteredEntries, setFilteredEntries] = useState<Disruption[]>([]);
  const [sortField, setSortField] = useState<SortField>("votes");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [filter, setFilter] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [updatingIds, setUpdatingIds] = useState<Set<string>>(new Set());
  const inputRef = useRef<HTMLInputElement>(null);

  // Ignore responses that arrive after the city changed or a newer request started
  const requestId = useRef(0);

  const loadDisruptions = React.useCallback(
    async (isInitialLoad = false) => {
      if (!city) return;
      const id = ++requestId.current;
      try {
        if (isInitialLoad) setIsLoading(true);
        const data = await fetchDisruptions(city);
        if (id === requestId.current) setOriginalEntries(data);
      } catch {
        // A failed background refresh keeps the current list; the next one will retry
      } finally {
        // Whichever request is the latest ends the loading state
        if (id === requestId.current) setIsLoading(false);
      }
    },
    [city]
  );

  const handleEntryUpdate = async (updatedEntry: Disruption) => {
    setUpdatingIds((prev) => new Set([...prev, updatedEntry.id]));
    await loadDisruptions(false);
    setUpdatingIds((prev) => {
      const next = new Set(prev);
      next.delete(updatedEntry.id);
      return next;
    });
  };

  useEffect(() => {
    if (!isCityLoading && city) {
      setOriginalEntries([]);
      loadDisruptions(true);
    }
  }, [city, isCityLoading, loadDisruptions]);

  useEffect(() => {
    if (lastUpdate) {
      loadDisruptions(false);
    }
  }, [lastUpdate, loadDisruptions]);

  // Quiet auto-refresh: every minute while the tab is visible, and right away
  // when the user comes back to the tab. No spinner, existing cards keep their place.
  useEffect(() => {
    if (!city) return;
    const refresh = () => {
      if (document.visibilityState === "visible") loadDisruptions(false);
    };
    const interval = window.setInterval(refresh, REFRESH_INTERVAL_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [city, loadDisruptions]);

  useEffect(() => {
    const normalizedFilter = sanitizeText(filter);
    const filtered = originalEntries.filter(
      (entry) =>
        sanitizeText(entry.line).includes(normalizedFilter) ||
        sanitizeText(entry.station).includes(normalizedFilter)
    );

    const sorted = [...filtered].sort((a, b) => {
      const compareLines = (a: string, b: string) => {
        const numA = parseInt(a);
        const numB = parseInt(b);
        if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
        if (!isNaN(numA)) return sortDirection === "asc" ? -1 : 1;
        if (!isNaN(numB)) return sortDirection === "asc" ? 1 : -1;
        return a.localeCompare(b);
      };

      if (sortField === "votes") {
        const scoreCompare =
          sortDirection === "asc" ? a.votes - b.votes : b.votes - a.votes;
        if (scoreCompare !== 0) return scoreCompare;
        const stationCompare = sanitizeText(a.station).localeCompare(
          sanitizeText(b.station)
        );
        if (stationCompare !== 0) return stationCompare;
        return compareLines(getLineValue(a.line), getLineValue(b.line));
      } else if (sortField === "station") {
        const stationCompare =
          sortDirection === "asc"
            ? sanitizeText(a.station).localeCompare(sanitizeText(b.station))
            : sanitizeText(b.station).localeCompare(sanitizeText(a.station));
        if (stationCompare !== 0) return stationCompare;
        const scoreCompare = b.votes - a.votes;
        if (scoreCompare !== 0) return scoreCompare;
        return compareLines(getLineValue(a.line), getLineValue(b.line));
      } else {
        const lineCompare = compareLines(
          getLineValue(a.line),
          getLineValue(b.line)
        );
        if (lineCompare !== 0) return lineCompare;
        const scoreCompare = b.votes - a.votes;
        if (scoreCompare !== 0) return scoreCompare;
        return sanitizeText(a.station).localeCompare(sanitizeText(b.station));
      }
    });

    setFilteredEntries(sorted);
  }, [sortField, sortDirection, filter, originalEntries]);

  const handleSort = (field: SortField) => {
    if (field === sortField) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
    setIsOpen(false);
  };

  const getSortIcon = (field: SortField) => {
    if (field === sortField) {
      return sortDirection === "asc" ? (
        <ArrowUp className="h-4 w-4" />
      ) : (
        <ArrowDown className="h-4 w-4" />
      );
    }
    return <ArrowUpDown className="h-4 w-4 opacity-40" />;
  };

  const handleInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Tab") {
      setIsOpen(false);
    }
  };

  const getLineValue = (line: string) => {
    const match = line.match(/Line (.+)/);
    if (!match) return line;
    return match[1];
  };

  const isFiltering = filter.trim().length > 0;

  return (
    <section className="w-full flex flex-col gap-4 h-full" aria-labelledby="reported-disruptions-title">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <h2 id="reported-disruptions-title" className="text-lg font-bold tracking-tight truncate lg:text-xl">
            {t("title")}
          </h2>
          {!isLoading && originalEntries.length > 0 && (
            <span className="animate-fade-in rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold tabular-nums text-primary dark:text-tertiary">
              {originalEntries.length}
            </span>
          )}
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              type="search"
              placeholder={t("search.placeholder")}
              aria-label={t("search.placeholder")}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              onKeyDown={handleInputKeyDown}
              ref={inputRef}
              className="pl-9"
            />
          </div>
          <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" aria-label={t("sort.title")} title={t("sort.title")}>
                <ArrowUpDown className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-auto">
              <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
                {t("sort.title")}
              </DropdownMenuLabel>
              <DropdownMenuItem onClick={() => handleSort("line")} className="gap-2">
                {getSortIcon("line")} {t("sort.byLine")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleSort("station")} className="gap-2">
                {getSortIcon("station")} {t("sort.byStation")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleSort("votes")} className="gap-2">
                {getSortIcon("votes")} {t("sort.byVotes")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <div className="flex flex-col gap-3" aria-live="polite" aria-busy={isLoading}>
        {isLoading ? (
          <>
            <span className="sr-only">{t("loading")}</span>
            {[0, 1, 2].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </>
        ) : filteredEntries.length > 0 ? (
          filteredEntries.map((entry, index) => (
            <EntryCard
              key={entry.id}
              entry={entry}
              index={index}
              onRefresh={() => handleEntryUpdate(entry)}
              isLoading={updatingIds.has(entry.id)}
            />
          ))
        ) : (
          <div className="animate-fade-in-up flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-foreground/15 px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-valid/10 text-valid">
              {isFiltering ? <SearchX className="h-6 w-6" /> : <CheckCircle2 className="h-6 w-6" />}
            </div>
            <div className="space-y-1">
              <p className="font-semibold">
                {isFiltering ? t("noResults") : t("noDisruptions")}
              </p>
              {!isFiltering && (
                <p className="text-sm text-muted-foreground">{t("noDisruptionsHint")}</p>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
